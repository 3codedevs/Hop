import { useSyncExternalStore } from 'react';

/** Tiny localStorage-backed store so demo choices survive a reload. */
function createStore<T>(key: string, fallback: T) {
  const listeners = new Set<() => void>();
  let value: T = fallback;
  try {
    const raw = localStorage.getItem(key);
    if (raw) value = JSON.parse(raw) as T;
  } catch {
    /* private mode or bad JSON: keep the fallback */
  }
  return {
    get: () => value,
    set(next: T) {
      value = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* storage full or blocked */
      }
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export type Role = 'commuter' | 'admin';
export const roleStore = createStore<Role>('hop.role', 'commuter');
export const useRole = () => useSyncExternalStore(roleStore.subscribe, roleStore.get);

export interface RecentTrip {
  from: string;
  to: string;
  t: string;
}
export const recentStore = createStore<RecentTrip[]>('hop.recent', []);
export const useRecent = () => useSyncExternalStore(recentStore.subscribe, recentStore.get);

export function rememberTrip(trip: RecentTrip) {
  const rest = recentStore.get().filter((r) => !(r.from === trip.from && r.to === trip.to));
  recentStore.set([trip, ...rest].slice(0, 6));
}

export type ThemePref = 'system' | 'light' | 'dark';
export const themeStore = createStore<ThemePref>('hop.theme', 'system');
export const useThemePref = () => useSyncExternalStore(themeStore.subscribe, themeStore.get);

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)');
const subscribeSystem = (l: () => void) => {
  const q = darkQuery();
  q.addEventListener('change', l);
  return () => q.removeEventListener('change', l);
};
/** The theme actually showing: the user's choice, or the phone's setting. */
export function useDark() {
  const pref = useThemePref();
  const systemDark = useSyncExternalStore(subscribeSystem, () => darkQuery().matches);
  return pref === 'dark' || (pref === 'system' && systemDark);
}

const desktopQuery = () => window.matchMedia('(min-width: 1024px)');
const subscribeDesktop = (l: () => void) => {
  const q = desktopQuery();
  q.addEventListener('change', l);
  return () => q.removeEventListener('change', l);
};
export const useDesktop = () => useSyncExternalStore(subscribeDesktop, () => desktopQuery().matches);

const toastListeners = new Set<(msg: string) => void>();
export const onToast = (l: (msg: string) => void) => {
  toastListeners.add(l);
  return () => {
    toastListeners.delete(l);
  };
};
export const toast = (msg: string) => toastListeners.forEach((l) => l(msg));

/** Trips finished in the live trip demo. */
export interface DoneTrip {
  id: string;
  from: string;
  to: string;
  fromName: string;
  toName: string;
  title: string;
  departAt: string;
  arriveAt: string;
  minutes: number;
  /** Minutes saved by taking Hop's new route around a jam. */
  savedMinutes: number;
  rerouted: boolean;
  /** When it was taken, ISO. */
  on: string;
}
export const tripLogStore = createStore<DoneTrip[]>('hop.trips', []);
export const useTripLog = () => useSyncExternalStore(tripLogStore.subscribe, tripLogStore.get);
export const logTrip = (trip: DoneTrip) => tripLogStore.set([trip, ...tripLogStore.get()].slice(0, 30));

// ---------------------------------------------------------------- demo account data
// Everything below lives on this device only. Nothing is sent anywhere.

const useStore = <T,>(s: ReturnType<typeof createStore<T>>) => useSyncExternalStore(s.subscribe, s.get);

export interface SavedPlaces {
  home?: string;
  work?: string;
  others: { label: string; placeId: string }[];
}
export const savedPlacesStore = createStore<SavedPlaces>('hop.places', { others: [] });
export const useSavedPlaces = () => useStore(savedPlacesStore);

export interface SavedRoute {
  from: string;
  to: string;
  t: string;
}
export const savedRoutesStore = createStore<SavedRoute[]>('hop.routes', []);
export const useSavedRoutes = () => useStore(savedRoutesStore);
export const isRouteSaved = (list: SavedRoute[], r: { from: string; to: string }) => list.some((x) => x.from === r.from && x.to === r.to);
export function toggleRoute(r: SavedRoute) {
  const list = savedRoutesStore.get();
  const saved = isRouteSaved(list, r);
  savedRoutesStore.set(saved ? list.filter((x) => !(x.from === r.from && x.to === r.to)) : [r, ...list]);
  return !saved;
}

export const savedCarsStore = createStore<string[]>('hop.savedCars', []);
export const useSavedCars = () => useStore(savedCarsStore);

export interface Booking {
  id: string;
  ref: string;
  carId: string;
  carName: string;
  area: string;
  owner: string;
  start: string;
  days: number;
  withDriver: boolean;
  total: number;
  deposit: number;
  card: string;
  on: string;
  /** requested: sent to the owner, card held but not charged. */
  status: 'requested' | 'confirmed' | 'declined' | 'cancelled';
}
export const bookingsStore = createStore<Booking[]>('hop.bookings', []);
export const useBookings = () => useStore(bookingsStore);

/** Demo owners answer a request within a few seconds (a real owner gets 2 hours). */
export const OWNER_REPLY_MS = 5000;
export function settleRequests() {
  const now = Date.now();
  const list = bookingsStore.get();
  const due = list.filter((b) => b.status === 'requested' && now - Date.parse(b.on) >= OWNER_REPLY_MS);
  if (!due.length) return;
  bookingsStore.set(list.map((b) => (due.includes(b) ? { ...b, status: 'confirmed' } : b)));
  due.forEach((b) => toast(`${b.owner} accepted your booking for the ${b.carName}.`));
}

// ---------------------------------------------------------------- requests to rent your car

export interface Renter {
  name: string;
  verified: boolean;
  rating: number;
  trips: number;
}
export interface RentRequest {
  id: string;
  listingId: string;
  carName: string;
  renter: Renter;
  note: string;
  /** First day, yyyy-mm-dd. */
  start: string;
  days: number;
  withDriver: boolean;
  /** What the owner earns after Hop's fee. */
  payout: number;
  status: 'pending' | 'accepted' | 'declined';
  on: string;
}
export const requestsStore = createStore<RentRequest[]>('hop.requests', []);
export const useRequests = () => useStore(requestsStore);

// ---------------------------------------------------------------- photo check at pickup and return

export interface CheckPhoto {
  src: string;
  at: string;
}
export interface CarCheck {
  carName: string;
  pickup: Record<string, CheckPhoto>;
  pickupDone?: string;
  back: Record<string, CheckPhoto>;
  backDone?: string;
  outcome?: { kind: 'clean' | 'damage'; note?: string; on: string };
}
export const checksStore = createStore<Record<string, CarCheck>>('hop.checks', {});
export const useChecks = () => useStore(checksStore);
export function updateCheck(id: string, carName: string, change: (c: CarCheck) => CarCheck) {
  const all = checksStore.get();
  const current = all[id] ?? { carName, pickup: {}, back: {} };
  checksStore.set({ ...all, [id]: change(current) });
}

// ---------------------------------------------------------------- driver days

export interface DriverPlan {
  from: string;
  to: string;
  /** Days you travel, e.g. Mon–Fri. */
  workDays: string[];
  /** The days a driver picks you up, every week. */
  driverDays: string[];
  goAt: string;
  /** Empty when the driver only takes you there. */
  backAt: string;
  /** One-off extra driver days for one week: { weekOf: Monday yyyy-mm-dd, days }. */
  extra: { weekOf: string; days: string[] };
  paused: boolean;
  on: string;
}
export const driverPlanStore = createStore<DriverPlan | null>('hop.driverPlan', null);
export const useDriverPlan = () => useStore(driverPlanStore);

export interface Verification {
  status: 'none' | 'verified';
  idType?: 'NIN' | 'Driver’s licence';
  last4?: string;
  on?: string;
}
export const verifyStore = createStore<Verification>('hop.verify', { status: 'none' });
export const useVerification = () => useStore(verifyStore);

export interface Listing {
  id: string;
  name: string;
  year: number;
  kind: string;
  placeId: string;
  pricePerDay: number;
  days: string[];
  status: 'In review' | 'Live' | 'Declined';
  on: string;
}
export const listingsStore = createStore<Listing[]>('hop.listings', []);
export const useListings = () => useStore(listingsStore);

export interface Payout {
  bank: string;
  account: string;
  name: string;
}
export const payoutStore = createStore<Payout | null>('hop.payout', null);
export const usePayout = () => useStore(payoutStore);

export interface SavedCard {
  id: string;
  brand: string;
  last4: string;
  exp: string;
}
export const cardsStore = createStore<SavedCard[]>('hop.cards', []);
export const useCards = () => useStore(cardsStore);

export interface NotifyPrefs {
  jams: boolean;
  leave: boolean;
  bookings: boolean;
}
export const notifyStore = createStore<NotifyPrefs>('hop.notify', { jams: true, leave: false, bookings: true });
export const useNotify = () => useStore(notifyStore);

/** Lagos BRT buses only take the Cowry card. Without one, Hop leaves BRT out. */
export const cowryStore = createStore<boolean>('hop.cowry', true);
export const useCowry = () => useStore(cowryStore);

export type Lang = 'en' | 'pcm' | 'yo' | 'ig' | 'ha';
export const langStore = createStore<Lang>('hop.lang', 'en');
export const useLang = () => useStore(langStore);

export interface ChatMessage {
  from: 'me' | 'owner';
  text: string;
  at: string;
}
export const chatsStore = createStore<Record<string, ChatMessage[]>>('hop.chats', {});
export const useChats = () => useStore(chatsStore);

export type ReportKind = 'jam' | 'flood' | 'accident' | 'no-bus' | 'checkpoint';
export interface Report {
  id: string;
  kind: ReportKind;
  placeId: string;
  note: string;
  on: string;
}
export const reportsStore = createStore<Report[]>('hop.reports', []);
export const useReports = () => useStore(reportsStore);

/** Who the home-safe check tells if you don't check in. Saved on this phone only. */
export interface SafeContact {
  /** Your name, as the contact knows you. */
  myName: string;
  name: string;
  phone: string;
}
export const safeContactStore = createStore<SafeContact | null>('hop.safeContact', null);
export const useSafeContact = () => useStore(safeContactStore);

/** Clears everything the demo account has saved. */
// Location: Hop asks once, explains why, and only then lets the browser ask
export const locationOkStore = createStore<boolean>('hop.locationOk', false);
export const useLocationOk = () => useStore(locationOkStore);

export function resetDemo() {
  recentStore.set([]);
  roleStore.set('commuter');
  tripLogStore.set([]);
  savedPlacesStore.set({ others: [] });
  savedRoutesStore.set([]);
  savedCarsStore.set([]);
  bookingsStore.set([]);
  requestsStore.set([]);
  checksStore.set({});
  driverPlanStore.set(null);
  verifyStore.set({ status: 'none' });
  listingsStore.set([]);
  payoutStore.set(null);
  cardsStore.set([]);
  notifyStore.set({ jams: true, leave: false, bookings: true });
  langStore.set('en');
  chatsStore.set({});
  reportsStore.set([]);
  safeContactStore.set(null);
}

/** Everything Hop keeps on this phone, gone: demo data, settings and choices. */
export function deleteLocalData() {
  resetDemo();
  themeStore.set('system');
  cowryStore.set(true);
  locationOkStore.set(false);
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('hop.')) localStorage.removeItem(k);
  } catch {
    /* storage blocked: the stores above are already cleared */
  }
}

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
