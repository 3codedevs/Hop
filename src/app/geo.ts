import type { LngLat, Place } from '../../shared/types';

/** Distance between two points in km. */
export function km(a: LngLat, b: LngLat) {
  const rad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * rad;
  const dLng = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Running distance (km) at each point of a path; the last value is its length. */
export function cumulative(path: LngLat[]) {
  const out = [0];
  for (let i = 1; i < path.length; i++) out.push(out[i - 1] + km(path[i - 1], path[i]));
  return out;
}

/** The point `d` km along a path, and the index of the segment it's on. */
export function pointAt(path: LngLat[], cum: number[], d: number): { p: LngLat; i: number } {
  if (path.length === 1 || d <= 0) return { p: path[0], i: 0 };
  const total = cum[cum.length - 1];
  if (d >= total) return { p: path[path.length - 1], i: path.length - 2 };
  let i = 1;
  while (cum[i] < d) i++;
  const k = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
  const a = path[i - 1];
  const b = path[i];
  return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], i: i - 1 };
}

/** The part of a path from d0 to d1 km along it. */
export function slicePath(path: LngLat[], cum: number[], d0: number, d1: number): LngLat[] {
  if (path.length < 2 || d1 <= d0) return [];
  const a = pointAt(path, cum, d0);
  const b = pointAt(path, cum, d1);
  return [a.p, ...path.slice(a.i + 1, b.i + 1), b.p];
}

/** How far along a path the point nearest to `p` is, and how far `p` is from it (both km). */
export function nearestAlong(p: LngLat, path: LngLat[], cum: number[]) {
  const kx = 111.32 * Math.cos((p[1] * Math.PI) / 180);
  const ky = 110.57;
  let best = { along: 0, off: Infinity };
  for (let i = 1; i < path.length; i++) {
    const ax = (path[i - 1][0] - p[0]) * kx;
    const ay = (path[i - 1][1] - p[1]) * ky;
    const dx = (path[i][0] - path[i - 1][0]) * kx;
    const dy = (path[i][1] - path[i - 1][1]) * ky;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
    const off = Math.hypot(ax + t * dx, ay + t * dy);
    if (off < best.off) best = { along: cum[i - 1] + t * (cum[i] - cum[i - 1]), off };
  }
  return best;
}

/** The demo place closest to a position, and how far away it is in km. */
export function nearestPlace(p: LngLat, places: Place[]) {
  let best: { place: Place; km: number } | null = null;
  for (const place of places) {
    const d = km(p, place.lngLat);
    if (!best || d < best.km) best = { place, km: d };
  }
  return best;
}

/** A gentle arc between two points, for previewing a trip before it's planned. */
export function arc(a: LngLat, b: LngLat, steps = 48): LngLat[] {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const c: LngLat = [mx - dy * 0.22, my + dx * 0.22];
  const out: LngLat[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
}
