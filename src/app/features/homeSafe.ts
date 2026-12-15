import type { SafeContact } from '../store';

/**
 * Home-safe check, the simple version (docs/HOME_SAFE_CHECK.md).
 *
 * It only uses the clock and the rider's own taps, never GPS judgement, so a
 * weak signal can't cause a false alarm. The rider is always asked first; the
 * contact only hears from Hop if the rider doesn't answer in time.
 */

/** Minutes, counted from the trip's departure day, like the trip screen's clock. */
export interface SafeCheck {
  contact: SafeContact;
  /** When the rider expects to be home. */
  homeBy: number;
  /** Minutes after the expected arrival. If the trip runs late, the check-in moves with it. */
  buffer: number;
  /** How long Hop waits for an answer before telling the contact. */
  waitMin: number;
  /** True once a late trip has pushed the check-in back. */
  moved?: boolean;
  status: 'watching' | 'paused' | 'asking' | 'alerted' | 'home' | 'cleared';
  /** Where the rider was last seen, kept for the contact's message. */
  lastSeen?: { near: string; at: number };
}

export const BUFFERS = [10, 20, 30] as const;
export const WAITS = [5, 10, 15] as const;
export const EMERGENCY = [
  { number: '112', label: 'Emergency' },
  { number: '767', label: 'Lagos emergency' },
] as const;

/** The check moves on by the clock alone. Returns the same object when nothing changes. */
export function advance(check: SafeCheck, now: number, arriveAt: number): SafeCheck {
  let c = check;
  // A late trip (a jam, a slow bus) pushes the check-in back, so nobody is told while the rider is still on the way
  if (c.status === 'watching' && arriveAt + c.buffer > c.homeBy) c = { ...c, homeBy: Math.ceil(arriveAt + c.buffer), moved: true };
  if (c.status === 'watching' && now >= c.homeBy) c = { ...c, status: 'asking' };
  if (c.status === 'asking' && now >= c.homeBy + c.waitMin) c = { ...c, status: 'alerted' };
  return c;
}

/** The clock still matters while Hop is waiting for the rider to say they're home. */
export const waiting = (check: SafeCheck | null) => !!check && (check.status === 'watching' || check.status === 'asking');

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

export function alertText(check: SafeCheck, clock: (m: number) => string) {
  const who = firstName(check.contact.myName);
  const seen = check.lastSeen ? ` Last shared location: near ${check.lastSeen.near} at ${clock(check.lastSeen.at)}.` : '';
  return `Hop: ${who} planned to be home by ${clock(check.homeBy)} and hasn’t checked in yet.${seen} This is a check-in reminder, not an emergency alert. If you can’t reach ${who}, call 112 or 767.`;
}
export const clearText = (check: SafeCheck) => `Hop: All good, false alarm. ${firstName(check.contact.myName)} is fine.`;
