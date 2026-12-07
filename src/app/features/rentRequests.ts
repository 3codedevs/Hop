import { requestsStore, uid, type Listing, type RentRequest, type Renter } from '../store';

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_MS = 86_400_000;
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const nice = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
export const dayList = (r: Pick<RentRequest, 'start' | 'days'>) => Array.from({ length: r.days }, (_, i) => iso(new Date(Date.parse(`${r.start}T12:00:00`) + i * DAY_MS)));
export const overlaps = (a: RentRequest, b: RentRequest) => a.listingId === b.listingId && dayList(a).some((d) => dayList(b).includes(d));

export const RENTERS: (Renter & { note: string; withDriver: boolean })[] = [
  { name: 'Tolu A.', verified: true, rating: 4.9, trips: 14, withDriver: false, note: 'Weekend in Lekki with my family. I’ll bring it back full.' },
  { name: 'Emeka N.', verified: true, rating: 4.7, trips: 6, withDriver: false, note: 'Need it for a wedding in Ikeja that day.' },
  { name: 'Chidi O.', verified: false, rating: 0, trips: 0, withDriver: false, note: 'First time on Hop. Can I get it this week?' },
  { name: 'Funmi B.', verified: true, rating: 5, trips: 22, withDriver: true, note: 'Client meetings across VI. With your driver, please.' },
];

/** The next run of days the car is listed for, starting at least `from` days ahead. */
export function nextFree(l: Listing, from: number, want: number) {
  for (let i = from; i < from + 14; i++) {
    const d = new Date(Date.now() + i * DAY_MS);
    if (!l.days.includes(WEEKDAY[d.getDay()])) continue;
    let n = 1;
    while (n < want && l.days.includes(WEEKDAY[new Date(d.getTime() + n * DAY_MS).getDay()])) n++;
    return { start: iso(d), days: n };
  }
  return { start: iso(new Date(Date.now() + from * DAY_MS)), days: 1 };
}

export const makeRequest = (l: Listing, who: (typeof RENTERS)[number], when: { start: string; days: number }): RentRequest => ({
  id: uid(),
  listingId: l.id,
  carName: `${l.name} ${l.year}`,
  renter: { name: who.name, verified: who.verified, rating: who.rating, trips: who.trips },
  note: who.note,
  ...when,
  withDriver: who.withDriver,
  payout: Math.round(l.pricePerDay * when.days * 0.85),
  status: 'pending',
  on: new Date().toISOString(),
});

/** Demo: a fresh car gets a few requests, two of them for the same days, so the owner has a real choice to make. */
export function seedRequests(l: Listing) {
  const first = nextFree(l, 2, 3);
  const later = nextFree(l, 9, 2);
  requestsStore.set([makeRequest(l, RENTERS[0], first), makeRequest(l, RENTERS[1], { start: first.start, days: 1 }), makeRequest(l, RENTERS[2], later), ...requestsStore.get()]);
}

