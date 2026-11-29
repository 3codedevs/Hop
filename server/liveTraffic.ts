import type { Place, TrafficSource } from '../shared/types.js';
import { simulatedTraffic, type Traffic } from './traffic.js';

/**
 * Live traffic for one trip, from the Google Routes API.
 *
 * TomTom isn't used: its coverage tables (Sept 2026) list no real-time
 * traffic for Nigeria, only route calculation.
 *
 * We ask the provider for a driving route between the trip's two places, at the
 * time the rider leaves, and compare the time with traffic to the time without
 * it. That ratio tells us how congested the road is right now. Hop's own model
 * still shapes the smaller legs (danfo hops, rides to a BRT stop), but it is
 * scaled so the whole trip matches what the provider sees.
 *
 * The key comes from the server environment only (GOOGLE_MAPS_API_KEY) and
 * never reaches the browser. With no key, or if the
 * provider fails or is slow, Hop falls back to the simulated model.
 */

interface Reading {
  /** Travel time with traffic divided by travel time on empty roads. */
  ratio: number;
  source: Exclude<TrafficSource, 'simulated'>;
  /** Minutes the traffic adds to this trip by car. */
  delayMinutes: number;
}

const TIMEOUT_MS = 2500;
const cache = new Map<string, { at: number; value: Reading | null }>();

function provider(): 'google' | null {
  return process.env.GOOGLE_MAPS_API_KEY ? 'google' : null;
}

/** When the rider leaves: now, or the next time the clock reads this time in Lagos. */
function departure(minuteOfDay: number, nowMinute: number, now: Date) {
  const ahead = (minuteOfDay - nowMinute + 1440) % 1440;
  if (ahead <= 5) return { isNow: true, date: now, ahead: 0 };
  return { isNow: false, date: new Date(now.getTime() + ahead * 60_000), ahead };
}

async function fromGoogle(a: Place, b: Place, when: ReturnType<typeof departure>): Promise<Reading | null> {
  const point = (p: Place) => ({ location: { latLng: { latitude: p.lngLat[1], longitude: p.lngLat[0] } } });
  const body: Record<string, unknown> = {
    origin: point(a),
    destination: point(b),
    travelMode: 'DRIVE',
    routingPreference: 'TRAFFIC_AWARE',
  };
  // Google rejects departure times in the past, so only send future ones.
  if (!when.isNow) body.departureTime = when.date.toISOString();

  const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY!,
      'X-Goog-FieldMask': 'routes.duration,routes.staticDuration',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Google ${res.status}`);
  const data = (await res.json()) as { routes?: { duration?: string; staticDuration?: string }[] };
  const r = data.routes?.[0];
  const seconds = (d: unknown) => (typeof d === 'string' ? Number.parseFloat(d) : Number.NaN);
  const withTraffic = seconds(r?.duration);
  const free = seconds(r?.staticDuration);
  if (!(withTraffic > 0 && free > 0)) return null;
  return { ratio: withTraffic / free, source: 'google', delayMinutes: Math.max(0, Math.round((withTraffic - free) / 60)) };
}

/** One reading per trip per 5 minutes (30 for future times), shared across requests. */
async function reading(a: Place, b: Place, minuteOfDay: number, nowMinute: number): Promise<Reading | null> {
  const which = provider();
  if (!which) return null;
  const now = new Date();
  const when = departure(minuteOfDay, nowMinute, now);
  const slot = when.isNow ? Math.floor(now.getTime() / 300_000) : `${minuteOfDay}@${Math.floor(now.getTime() / 1_800_000)}`;
  const key = `${which}:${a.id}:${b.id}:${slot}`;
  const hit = cache.get(key);
  if (hit) return hit.value;

  let value: Reading | null = null;
  try {
    value = await fromGoogle(a, b, when);
  } catch (e) {
    console.warn(`[hop] live traffic unavailable, using the simulated model: ${(e as Error).message}`);
  }
  // Ratios outside this range mean a bad reading (a closed road, a ferry route), not traffic.
  if (value && !(value.ratio >= 0.8 && value.ratio <= 6)) value = null;

  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), value });
  return value;
}

export interface TripTraffic {
  traffic: Traffic;
  source: TrafficSource;
  /** Extra minutes by car because of traffic, when a provider measured it. */
  delayMinutes?: number;
}

/**
 * Hop's traffic model for this trip, matched to live conditions when a
 * provider is set up, otherwise the simulated model on its own.
 */
export async function trafficForTrip(from: Place, to: Place, minuteOfDay: number, nowMinute: number): Promise<TripTraffic> {
  const sim = simulatedTraffic(minuteOfDay);
  const live = await reading(from, to, minuteOfDay, nowMinute);
  if (!live) return { traffic: sim, source: 'simulated' };

  // Scale the model so this exact trip matches the provider's reading.
  const simTrip = sim.factor(from, to);
  const k = Math.min(2.5, Math.max(0.4, live.ratio / simTrip));
  const simJam = simTrip - 1;
  const base = Math.min(1.6, Math.max(0, simJam > 0.05 ? sim.base * ((live.ratio - 1) / simJam) : live.ratio - 1));

  return {
    traffic: { base, factor: (a, b) => Math.max(1, sim.factor(a, b) * k) },
    source: live.source,
    delayMinutes: live.delayMinutes,
  };
}
