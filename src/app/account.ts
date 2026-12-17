import { useSyncExternalStore } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { cowryStore, deleteLocalData, langStore, notifyStore, savedPlacesStore, savedRoutesStore, themeStore, type Lang, type SavedPlaces, type SavedRoute, type ThemePref } from './store';

/**
 * Hop accounts (phase 1, task 3).
 *
 * Without VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, Hop stays a
 * device-only demo. With them, people log in with an email and password to plan
 * a trip, and their saved places, saved trips and settings follow them to any
 * phone. On first sign-in, whatever is already saved in this browser is
 * moved into the account, so nobody loses anything.
 */

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

// ---------------------------------------------------------------- "Remember me"

/** Remembered sessions outlive the browser. Others go when the tab or browser closes. */
const REMEMBER = 'hop.remember';
const safely = <T>(read: () => T, fallback: T) => {
  try {
    return read();
  } catch {
    return fallback; // storage blocked or full
  }
};
export const remembered = () => safely(() => localStorage.getItem(REMEMBER) !== 'no', true);
const setRemembered = (yes: boolean) => safely(() => localStorage.setItem(REMEMBER, yes ? 'yes' : 'no'), undefined);

const sessionStore = {
  getItem: (k: string) => safely(() => sessionStorage.getItem(k) ?? localStorage.getItem(k), null),
  setItem: (k: string, v: string) =>
    safely(() => {
      const [keep, clear] = remembered() ? [localStorage, sessionStorage] : [sessionStorage, localStorage];
      keep.setItem(k, v);
      clear.removeItem(k);
    }, undefined),
  removeItem: (k: string) =>
    safely(() => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    }, undefined),
};

/** Arrived from an email link that has expired or was already used. Read before Supabase touches the URL. */
export const emailLinkFailed = window.location.hash.includes('error_code=');

export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { storage: sessionStore } }) : null;
export const accountsOn = !!supabase;

// ---------------------------------------------------------------- who is signed in

export interface AccountUser {
  id: string;
  email: string;
}
export type SyncState = 'idle' | 'syncing' | 'synced' | 'error';

interface AccountState {
  user: AccountUser | null;
  sync: SyncState;
  /** False until Supabase has said whether there's a saved session. */
  ready: boolean;
  /** Looking around without an account, only possible where accounts aren't set up. */
  demo: boolean;
}

const DEMO = 'hop.demo';
let state: AccountState = { user: null, sync: 'idle', ready: !supabase, demo: !supabase && safely(() => sessionStorage.getItem(DEMO) === 'yes', false) };
const listeners = new Set<() => void>();
const setState = (next: Partial<AccountState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useAccount = () => useSyncExternalStore(subscribe, () => state);

/** Where accounts aren't set up nobody can log in, so let people into the demo for this visit. */
export function openDemo() {
  if (supabase) return;
  safely(() => sessionStorage.setItem(DEMO, 'yes'), undefined);
  setState({ demo: true });
}

// ---------------------------------------------------------------- email and password

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const validEmail = (email: string) => EMAIL.test(email.trim());
export const MIN_PASSWORD = 8;

const NOT_SET_UP = 'Accounts aren’t set up on this copy of Hop yet.';
/** Links in emails come back here. Supabase must allow this address (see the README). */
const loginUrl = (next: string, reset = false) => `${window.location.origin}/app/login?${new URLSearchParams({ ...(reset ? { reset: '1' } : {}), next })}`;

export async function logIn(email: string, password: string, remember: boolean) {
  if (!supabase) throw new Error(NOT_SET_UP);
  setRemembered(remember);
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(friendly(error));
}

/** 'confirm' means Supabase wants the email address confirmed before the first login. */
export async function signUp(email: string, password: string, next: string): Promise<'in' | 'confirm'> {
  if (!supabase) throw new Error(NOT_SET_UP);
  setRemembered(true);
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: loginUrl(next) } });
  if (error) throw new Error(friendly(error));
  return data.session ? 'in' : 'confirm';
}

export async function sendReset(email: string, next: string) {
  if (!supabase) throw new Error(NOT_SET_UP);
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: loginUrl(next, true) });
  if (error) throw new Error(friendly(error));
}

/** Opening the reset link logs them in, so this only has to change the password. */
export async function setNewPassword(password: string) {
  if (!supabase) throw new Error(NOT_SET_UP);
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(friendly(error));
}

export async function signOut() {
  // Saved things stay on this phone after signing out; they're just no longer synced
  await supabase?.auth.signOut();
}

/**
 * Delete the account and everything in it, then everything Hop keeps on this phone.
 * Signed out, this just clears the phone.
 */
export async function deleteMyData() {
  if (supabase && state.user) {
    clearTimeout(timer);
    const { error } = await supabase.rpc('delete_my_account');
    if (error) throw new Error(friendly(error));
    // The account is gone, so only the session on this phone needs clearing
    await supabase.auth.signOut({ scope: 'local' });
    setState({ user: null, sync: 'idle' });
  }
  deleteLocalData();
}

function friendly({ code, message }: { code?: string; message: string }) {
  switch (code) {
    case 'invalid_credentials': return 'That email and password don’t match. Try again, or reset your password.';
    case 'email_not_confirmed': return 'Open the link we emailed you to finish signing up, then log in.';
    case 'user_already_exists':
    case 'email_exists': return 'There’s already an account with this email. Log in, or reset your password.';
    case 'weak_password': return 'That password is too easy to guess. Try a longer one.';
    case 'same_password': return 'That’s already your password. Choose a different one.';
    case 'email_address_invalid': return 'That email address doesn’t look right. Check it and try again.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit': return 'Too many tries. Please wait a few minutes and try again.';
  }
  if (/fetch|network/i.test(message)) return 'Hop couldn’t connect. Check your data and try again.';
  return 'Something went wrong. Please try again.';
}

// ---------------------------------------------------------------- moving data between this phone and the account

interface PlaceRow {
  id?: string;
  kind: 'home' | 'work' | 'other';
  label: string;
  place_id: string;
}
interface TripRow {
  id?: string;
  from_place: string;
  to_place: string;
  leave_at: string;
}
interface SettingsRow {
  theme: ThemePref;
  lang: Lang;
  cowry: boolean;
  notify_jams: boolean;
  notify_leave: boolean;
  notify_bookings: boolean;
}

const HOME = 'Home';
const WORK = 'Work';

export function placesToRows(p: SavedPlaces): PlaceRow[] {
  const rows: PlaceRow[] = [];
  if (p.home) rows.push({ kind: 'home', label: HOME, place_id: p.home });
  if (p.work) rows.push({ kind: 'work', label: WORK, place_id: p.work });
  for (const o of p.others) rows.push({ kind: 'other', label: o.label, place_id: o.placeId });
  return rows;
}
export function rowsToPlaces(rows: PlaceRow[]): SavedPlaces {
  return {
    home: rows.find((r) => r.kind === 'home')?.place_id,
    work: rows.find((r) => r.kind === 'work')?.place_id,
    others: rows.filter((r) => r.kind === 'other').map((r) => ({ label: r.label, placeId: r.place_id })),
  };
}

/**
 * First sign-in on a phone: keep everything from both sides. The account's home
 * and work win if both have one (they were set on purpose, maybe on another
 * phone); every other place and saved trip from either side is kept.
 */
export function mergePlaces(cloud: SavedPlaces, local: SavedPlaces): SavedPlaces {
  const others = [...cloud.others];
  for (const o of local.others) if (!others.some((x) => x.label === o.label)) others.push(o);
  return { home: cloud.home ?? local.home, work: cloud.work ?? local.work, others };
}
export function mergeTrips(cloud: SavedRoute[], local: SavedRoute[]): SavedRoute[] {
  const out = [...cloud];
  for (const r of local) if (!out.some((x) => x.from === r.from && x.to === r.to)) out.push(r);
  return out;
}

const settingsNow = (): SettingsRow => {
  const n = notifyStore.get();
  return { theme: themeStore.get(), lang: langStore.get(), cowry: cowryStore.get(), notify_jams: n.jams, notify_leave: n.leave, notify_bookings: n.bookings };
};

// While cloud data is being written into the local stores, don't send it straight back
let applying = false;
function applyLocally(places: SavedPlaces, trips: SavedRoute[], settings: SettingsRow | null) {
  applying = true;
  try {
    savedPlacesStore.set(places);
    savedRoutesStore.set(trips);
    if (settings) {
      themeStore.set(settings.theme);
      langStore.set(settings.lang);
      cowryStore.set(settings.cowry);
      notifyStore.set({ jams: settings.notify_jams, leave: settings.notify_leave, bookings: settings.notify_bookings });
    }
  } finally {
    applying = false;
  }
}

async function must<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>) {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}

/** Make the account match this phone: add or update what's here, then remove what isn't. */
async function pushAll(userId: string) {
  if (!supabase) return;
  const sb = supabase;
  const places = placesToRows(savedPlacesStore.get()).map((r) => ({ ...r, user_id: userId }));
  const trips = savedRoutesStore.get().map((r) => ({ from_place: r.from, to_place: r.to, leave_at: r.t, user_id: userId }));

  // Home and work can only be one each, so clear a changed one before writing the new one
  const existing = await must(sb.from('saved_places').select('id, kind, label, place_id'));
  const keepPlace = (r: PlaceRow) => places.some((p) => p.kind === r.kind && p.label === r.label);
  const gonePlaces = (existing as PlaceRow[]).filter((r) => !keepPlace(r)).map((r) => r.id as string);
  if (gonePlaces.length) await must(sb.from('saved_places').delete().in('id', gonePlaces));
  if (places.length) await must(sb.from('saved_places').upsert(places, { onConflict: 'user_id,kind,label' }));

  const existingTrips = (await must(sb.from('saved_trips').select('id, from_place, to_place, leave_at'))) as TripRow[];
  const goneTrips = existingTrips.filter((r) => !trips.some((t) => t.from_place === r.from_place && t.to_place === r.to_place)).map((r) => r.id as string);
  if (goneTrips.length) await must(sb.from('saved_trips').delete().in('id', goneTrips));
  if (trips.length) await must(sb.from('saved_trips').upsert(trips, { onConflict: 'user_id,from_place,to_place' }));

  await must(sb.from('settings').upsert({ ...settingsNow(), user_id: userId, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }));
}

// Two small notes kept on this phone so a sign-in knows what it's looking at:
//  OWNER: whose account the saved things on this phone were last synced with.
//  DIRTY: something changed on this phone that the account hasn't received yet.
const OWNER = 'hop.accountOwner';
const DIRTY = 'hop.accountDirty';
const readNote = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const writeNote = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage blocked or full */
  }
};

/**
 * After signing in, work out which side wins:
 *  - First time anyone signs in on this phone: keep everything from both sides,
 *    so nobody loses what they saved before making an account.
 *  - Same person as last time: the account wins, so something deleted on another
 *    phone stays deleted. The exception is changes made here that haven't reached
 *    the account yet (offline, or while logged out): those win and are sent up.
 *  - A different person than last time (a shared phone): the account wins and
 *    the last person's places are never copied into this one.
 */
async function syncOnSignIn(userId: string) {
  if (!supabase) return;
  const sb = supabase;
  setState({ sync: 'syncing' });
  try {
    const [placeRows, tripRows, settingsRows] = await Promise.all([
      must(sb.from('saved_places').select('kind, label, place_id')),
      must(sb.from('saved_trips').select('from_place, to_place, leave_at').order('created_at')),
      must(sb.from('settings').select('theme, lang, cowry, notify_jams, notify_leave, notify_bookings')),
    ]);
    const cloudPlaces = rowsToPlaces(placeRows as PlaceRow[]);
    const cloudTrips = (tripRows as TripRow[]).map((r) => ({ from: r.from_place, to: r.to_place, t: r.leave_at }));
    const cloudSettings = ((settingsRows as SettingsRow[])[0] ?? null) as SettingsRow | null;

    const owner = readNote(OWNER);
    const unsent = readNote(DIRTY) === 'yes';
    if (!owner) {
      applyLocally(mergePlaces(cloudPlaces, savedPlacesStore.get()), mergeTrips(cloudTrips, savedRoutesStore.get()), cloudSettings);
      await pushAll(userId);
    } else if (owner === userId && unsent) {
      await pushAll(userId);
    } else {
      applyLocally(cloudPlaces, cloudTrips, cloudSettings);
    }
    writeNote(OWNER, userId);
    writeNote(DIRTY, 'no');
    setState({ sync: 'synced' });
  } catch {
    setState({ sync: 'error' });
  }
}

// ---------------------------------------------------------------- keep syncing while signed in

let timer: ReturnType<typeof setTimeout> | undefined;
/** Counts changes made here, so a push can tell whether anything new came in while it ran. */
let changes = 0;
function schedulePush() {
  if (applying) return;
  changes++;
  writeNote(DIRTY, 'yes');
  const user = state.user;
  if (!user) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    // Logged out, or someone else logged in, since this was scheduled
    if (state.user?.id !== user.id) return;
    const seen = changes;
    setState({ sync: 'syncing' });
    try {
      await pushAll(user.id);
      if (seen === changes) writeNote(DIRTY, 'no');
      setState({ sync: 'synced' });
    } catch {
      setState({ sync: 'error' });
    }
  }, 800);
}

/** Retry after a failed sync, e.g. once the phone is back online. */
export const retrySync = () => state.user && void syncOnSignIn(state.user.id);

if (supabase) {
  for (const s of [savedPlacesStore, savedRoutesStore, themeStore, langStore, cowryStore, notifyStore]) s.subscribe(schedulePush);
  supabase.auth.onAuthStateChange((event, session) => {
    const user = session?.user ? { id: session.user.id, email: session.user.email ?? '' } : null;
    const changed = user?.id !== state.user?.id;
    // A push still waiting when someone logs out would only fail
    if (!user) clearTimeout(timer);
    setState({ user, ready: true, ...(user ? {} : { sync: 'idle' as SyncState }) });
    // Don't call Supabase inside this callback (it can deadlock); start the sync just after
    if (user && (changed || event === 'SIGNED_IN')) setTimeout(() => void syncOnSignIn(user.id), 0);
  });
  window.addEventListener('online', () => state.sync === 'error' && retrySync());
}
