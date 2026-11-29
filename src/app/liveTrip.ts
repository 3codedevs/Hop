import type { Leg, LngLat, Place, TravelMode } from '../../shared/types';
import { cumulative, nearestAlong, pointAt, slicePath } from './geo';

/** Ways of travelling that sit in road traffic, so a jam can be on them. */
export const ON_ROAD: TravelMode[] = ['ride', 'rental', 'danfo', 'keke', 'brt'];

/** Minutes a jam costs you if you stay on your way. The BRT has its own lane. */
export const jamCost = (mode: TravelMode, delay: number) => (mode === 'brt' ? 3 : mode === 'ride' || mode === 'rental' || mode === 'danfo' || mode === 'keke' ? delay : 0);

/** A slow stretch you chose to sit through: crawl `minutes` extra over 1.2 km around `km`. */
export interface Delay {
  km: number;
  minutes: number;
}

const ZONE = 0.6;

/**
 * A trip laid out end to end: one long path, where each leg starts, and a
 * timeline of (km, minute) points, so we can go from time to place and back.
 */
export interface Track {
  legs: Leg[];
  path: LngLat[];
  cum: number[];
  /** km along the whole trip where each leg starts. */
  starts: number[];
  lens: number[];
  timeline: [number, number][];
  totalKm: number;
  totalMinutes: number;
}

export function buildTrack(legs: Leg[], delays: Delay[] = []): Track {
  const path: LngLat[] = [];
  const starts: number[] = [];
  const lens: number[] = [];
  let km = 0;
  for (const leg of legs) {
    const c = cumulative(leg.path);
    starts.push(km);
    lens.push(c[c.length - 1]);
    km += c[c.length - 1];
    path.push(...leg.path);
  }
  const cum = cumulative(path);

  const timeline: [number, number][] = [[0, 0]];
  let t = 0;
  legs.forEach((leg, i) => {
    const s = starts[i];
    const len = lens[i];
    if (len === 0) {
      t += leg.minutes;
      timeline.push([s, t]);
      return;
    }
    const rate = leg.minutes / len;
    let at = s;
    for (const d of delays.filter((x) => x.km >= s - ZONE && x.km <= s + len + ZONE).sort((a, b) => a.km - b.km)) {
      const zs = Math.max(at, d.km - ZONE);
      const ze = Math.min(s + len, d.km + ZONE);
      if (ze <= zs) continue;
      t += (zs - at) * rate;
      timeline.push([zs, t]);
      t += (ze - zs) * rate + d.minutes;
      timeline.push([ze, t]);
      at = ze;
    }
    t += (s + len - at) * rate;
    timeline.push([s + len, t]);
  });

  return { legs, path, cum, starts, lens, timeline, totalKm: km, totalMinutes: t };
}

/** How far along the trip you are after `minutes`. */
export function kmAt(tr: Track, minutes: number) {
  const tl = tr.timeline;
  if (minutes <= 0) return 0;
  for (let i = 1; i < tl.length; i++) {
    const [k0, t0] = tl[i - 1];
    const [k1, t1] = tl[i];
    if (minutes <= t1) return t1 === t0 ? k1 : k0 + ((minutes - t0) / (t1 - t0)) * (k1 - k0);
  }
  return tr.totalKm;
}

/** How many minutes into the trip you reach `km`. */
export function minutesAt(tr: Track, km: number) {
  const tl = tr.timeline;
  if (km <= 0) return 0;
  for (let i = 1; i < tl.length; i++) {
    const [k0, t0] = tl[i - 1];
    const [k1, t1] = tl[i];
    if (km <= k1 && k1 > k0) return t0 + ((km - k0) / (k1 - k0)) * (t1 - t0);
  }
  return tr.totalMinutes;
}

/** Which leg you're on at `km`. */
export function legAt(tr: Track, km: number) {
  let i = 0;
  for (let j = 1; j < tr.starts.length; j++) if (tr.starts[j] <= km) i = j;
  return i;
}

export const positionAt = (tr: Track, km: number) => pointAt(tr.path, tr.cum, km).p;
export const travelled = (tr: Track, km: number) => slicePath(tr.path, tr.cum, 0, km);
export const remaining = (tr: Track, km: number) => slicePath(tr.path, tr.cum, km, tr.totalKm);

/**
 * Where to put a demo jam, and the stop before it where you could still change
 * route. Picks the first stop ahead of you that sits on the route, then puts the
 * jam just under 2 km past it, on a part of the trip that's in road traffic.
 */
export function placeJam(tr: Track, atKm: number, places: Place[], skip: string[]): { jamKm: number; stop: Place | null; stopKm: number } | null {
  const onRoad = (km: number) => ON_ROAD.includes(tr.legs[legAt(tr, km)].mode);
  const ahead = places
    .filter((p) => !skip.includes(p.id))
    .map((p) => ({ p, ...nearestAlong(p.lngLat, tr.path, tr.cum) }))
    .filter((x) => x.off < 1 && x.along > atKm + 0.4 && x.along < tr.totalKm - 1.2)
    .sort((a, b) => a.along - b.along);
  for (const c of ahead) {
    const jamKm = Math.min(c.along + 1.8, tr.totalKm - 0.8);
    if (jamKm > c.along + 0.5 && onRoad(jamKm)) return { jamKm, stop: c.p, stopKm: c.along };
  }
  // No stop to change at: the jam is still ahead, you just can't avoid it
  const left = tr.totalKm - atKm;
  const jamKm = atKm + Math.min(2.5, left / 2);
  if (left > 1.5 && onRoad(jamKm)) return { jamKm, stop: null, stopKm: atKm };
  return null;
}

/** The trip up to `stop`, ending there, followed by the new legs from it. */
export function splice(tr: Track, stopKm: number, stop: Place, next: Leg[]): Leg[] {
  const k = legAt(tr, stopKm);
  const kept = tr.legs.slice(0, k);
  const leg = tr.legs[k];
  const into = stopKm - tr.starts[k];
  const frac = tr.lens[k] ? into / tr.lens[k] : 1;
  const cut: Leg = {
    ...leg,
    to: stop.name,
    toId: stop.id,
    minutes: leg.minutes * frac,
    instruction: leg.instruction.replace(/ to .+$/, ` to ${stop.name}`),
    path: [...slicePath(leg.path, cumulative(leg.path), 0, into), stop.lngLat],
  };
  const [first, ...rest] = next;
  // Staying in the same car: one leg, a new road
  if (first && first.mode === cut.mode && (cut.mode === 'ride' || cut.mode === 'rental')) {
    return [...kept, { ...first, from: cut.from, fromId: cut.fromId, minutes: cut.minutes + first.minutes, cost: cut.cost, path: [...cut.path, ...first.path.slice(1)] }, ...rest];
  }
  return [...kept, cut, ...next];
}
