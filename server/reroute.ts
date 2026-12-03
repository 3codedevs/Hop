import type { LngLat, Place, RerouteResponse, TravelMode, TripOption } from '../shared/types.js';
import { LANDMARKS } from './data/landmarks.js';
import { PLACES, PRICES } from './data/network.js';
import { clock, km, plan, roadKm, roadPath } from './planner.js';
import type { Traffic } from './traffic.js';

/** A road counts as blocked if it passes this close to the jam. */
const JAM_RADIUS_KM = 0.6;
/** Extra minutes a car spends getting through the jam. */
export const JAM_DELAY_MINUTES = 28;
const ROAD_KMH = 34;

/** Shortest distance from a point to a path, in km (flat-earth maths is fine at city scale). */
export function distanceToPathKm(p: LngLat, path: LngLat[]) {
  const kx = 111.32 * Math.cos((p[1] * Math.PI) / 180);
  const ky = 110.57;
  let best = Infinity;
  for (let i = 0; i < path.length; i++) {
    const ax = (path[i][0] - p[0]) * kx;
    const ay = (path[i][1] - p[1]) * ky;
    if (i === 0 || path.length === 1) {
      best = Math.min(best, Math.hypot(ax, ay));
      continue;
    }
    const bx = (path[i - 1][0] - p[0]) * kx;
    const by = (path[i - 1][1] - p[1]) * ky;
    const dx = ax - bx;
    const dy = ay - by;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, -(bx * dx + by * dy) / len)) : 0;
    best = Math.min(best, Math.hypot(bx + t * dx, by + t * dy));
  }
  return best;
}

/** Same traffic, except roads through the jam take JAM_DELAY_MINUTES longer by car or danfo. */
export function withJam(t: Traffic, jam: LngLat): Traffic & { blocked(a: Place, b: Place): boolean } {
  const memo = new Map<string, boolean>();
  const blocked = (a: Place, b: Place) => {
    const key = `${a.id}|${b.id}`;
    let hit = memo.get(key);
    if (hit === undefined) {
      hit = distanceToPathKm(jam, roadPath(a, b)) <= JAM_RADIUS_KM;
      memo.set(key, hit);
    }
    return hit;
  };
  return {
    base: t.base,
    blocked,
    factor(a, b) {
      const f = t.factor(a, b);
      if (!blocked(a, b)) return f;
      const freeFlow = (roadKm(a, b) / ROAD_KMH) * 60;
      return f + JAM_DELAY_MINUTES / Math.max(4, freeFlow);
    },
  };
}

/** What Lagosians would call the spot: the nearest landmark, or the nearest stop. */
function nearName(p: LngLat) {
  const lm = LANDMARKS.map((l) => ({ name: l.name, d: km(p, l.lngLat) })).sort((a, b) => a.d - b.d)[0];
  if (lm && lm.d < 1.5) return lm.name;
  const place = PLACES.map((x) => ({ name: x.name, d: km(p, x.lngLat) })).sort((a, b) => a.d - b.d)[0];
  return place ? `${place.name}` : 'the road ahead';
}

/** The quickest way by car that goes round the jam through one other stop. */
function detour(from: Place, to: Place, jam: LngLat, traffic: Traffic, t: ReturnType<typeof withJam>, depart: number, mode: 'ride' | 'rental'): TripOption | null {
  const direct = roadKm(from, to);
  const usual = traffic.factor(from, to); // ordinary traffic for the hour, without the jam
  let best: { via: Place; d: number } | null = null;
  for (const via of PLACES) {
    if (via.id === from.id || via.id === to.id) continue;
    if (km(via.lngLat, jam) < 2) continue; // "via Ikoyi" reads wrong when the jam is at Ikoyi
    if (t.blocked(from, via) || t.blocked(via, to)) continue;
    const d = roadKm(from, via) + roadKm(via, to);
    if (d > direct * 1.9 + 3) continue;
    if (!best || d < best.d) best = { via, d };
  }
  if (!best) return null;
  const { via, d } = best;
  const drive = (d / ROAD_KMH) * 60 * usual;
  const minutes = Math.round(drive);
  // Ride: the same fare formula as the planner, for the new distance. Driving: just the fuel.
  const round100 = (n: number) => Math.max(100, Math.round(n / 100) * 100);
  const fare = mode === 'ride' ? (600 + 140 * d + 18 * drive) * (1 + 0.6 * Math.min(1, traffic.base)) : (d * PRICES.rentalLitresPer100km * PRICES.petrolPerLitre) / 100;
  const cost = mode === 'ride' ? { min: round100(fare * 0.9), max: round100(fare * 1.15), estimate: true } : { min: round100(fare), max: round100(fare), estimate: true };
  const first = roadPath(from, via);
  const path = [...first, ...roadPath(via, to).slice(1)];
  const verb = mode === 'ride' ? 'Ride' : 'Drive';
  return {
    id: `${mode}-via-${via.id}`,
    mode,
    title: `${verb} via ${via.name}`,
    minutes,
    cost,
    legs: [
      {
        mode,
        from: from.name,
        to: to.name,
        fromId: from.id,
        toId: to.id,
        minutes,
        cost,
        instruction: `${verb} to ${to.name} via ${via.name}`,
        detail: `Goes round the jam · about ${d.toFixed(1)} km`,
        path,
      },
    ],
    arriveAt: clock(depart + minutes),
    tags: [],
    note: 'Stays out of the jam.',
  };
}

export interface RerouteInput {
  from: Place;
  to: Place;
  minuteOfDay: number;
  jam: LngLat;
  /** The way you're travelling now, so a similar way wins a near tie. */
  mode: TravelMode;
  /** False when you have no Cowry card. */
  brt?: boolean;
}

export function reroute({ from, to, minuteOfDay, jam, mode, brt = true }: RerouteInput, traffic: Traffic): RerouteResponse {
  const t = withJam(traffic, jam);
  const p = plan({ from: from.id, to: to.id, minuteOfDay, prefer: 'fastest', brt }, t);
  const byCar = mode === 'ride' || mode === 'rental';

  const candidates = p.options.filter((o) => o.mode !== 'rental' || mode === 'rental');
  if (byCar) {
    const around = detour(from, to, jam, traffic, t, minuteOfDay, mode);
    if (around) candidates.push(around);
  }
  // Fastest wins; a way like yours wins anything within 3 minutes, so Hop doesn't make you switch for nothing
  const weight = (o: TripOption) => o.minutes - (o.mode === mode ? 3 : 0);
  candidates.sort((a, b) => weight(a) - weight(b));
  const [best, ...others] = candidates;
  const usual = plan({ from: from.id, to: to.id, minuteOfDay, prefer: 'fastest', brt }, traffic).options.find((o) => o.mode === mode);

  return {
    at: clock(minuteOfDay),
    from,
    to,
    jam: { lngLat: jam, near: nearName(jam) },
    delayMinutes: JAM_DELAY_MINUTES,
    best,
    others: others.slice(0, 2),
    usualMinutes: usual?.minutes ?? null,
  };
}
