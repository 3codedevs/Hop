import type { Prefer } from '../../shared/types';

type Params = Partial<{ from: string; to: string; t: string; prefer: Prefer; opt: string; by: string }>;

const qs = (p: Params) => {
  const s = new URLSearchParams(Object.entries(p).filter((e): e is [string, string] => !!e[1])).toString();
  return s ? `?${s}` : '';
};

export const planPath = (p: Params) => `/app/plan${qs(p)}`;
export const tripPath = (p: Params) => `/app/go${qs(p)}`;
export const homePath = (p: Params = {}) => `/app${qs(p)}`;

const qsAny = (p: Record<string, string | undefined>) => qs(p as Params);
export const dayPath = (p: { stops?: string[]; t?: string; stay?: string; ppl?: string } = {}) => `/app/day${qsAny({ stops: p.stops?.join(','), t: p.t, stay: p.stay, ppl: p.ppl === '1' ? undefined : p.ppl })}`;
export const airportPath = (p: { to?: string; land?: string; flight?: string } = {}) => `/app/airport${qsAny(p)}`;

/** A day of errands that shows the rent-or-ride sum. */
export const DEMO_DAY = { stops: ['ikeja', 'yaba', 'vi', 'lekki-phase-1', 'ikeja', 'vi'], t: '09:00', stay: '30' };

export const DEMO_TRIP = { from: 'yaba', to: 'lekki-phase-1', t: '08:00' } as const;

export const POPULAR_TRIPS = [
  { from: 'ikorodu', to: 'obalende', t: '07:30' },
  { from: 'ikeja', to: 'vi', t: '08:00' },
  { from: 'festac', to: 'vi', t: '17:30' },
  { from: 'agbado', to: 'yaba', t: '08:00' },
] as const;

export const PREFS: { id: Prefer; label: string }[] = [
  { id: 'best', label: 'Best overall' },
  { id: 'cheapest', label: 'Cheapest' },
  { id: 'fastest', label: 'Fastest' },
];
export const isPrefer = (v: string | null): v is Prefer => PREFS.some((p) => p.id === v);
