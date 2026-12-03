import type { LngLat, TravelMode } from '../shared/types.js';
import { PLACE_BY_ID } from '../server/data/network.js';
import { badRequest, json, lagosMinuteNow, parseClock } from '../server/http.js';
import { trafficForTrip } from '../server/liveTraffic.js';
import { reroute } from '../server/reroute.js';

const MODES: TravelMode[] = ['brt', 'rail', 'danfo', 'keke', 'ride', 'rental', 'walk'];

/** A jam on your route: the best way on from the next stop. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const a = PLACE_BY_ID.get(q.get('from') ?? '');
  const b = PLACE_BY_ID.get(q.get('to') ?? '');
  if (!a || !b) return badRequest('Choose a start and a destination from the list.');
  if (a.id === b.id) return badRequest('You’re already there.');

  const nowMinute = lagosMinuteNow();
  const t = q.get('t');
  const minuteOfDay = t ? parseClock(t) : nowMinute;
  if (minuteOfDay === null) return badRequest('Time must look like 08:30.');

  const jam = (q.get('jam') ?? '').split(',').map(Number);
  if (jam.length !== 2 || !jam.every(Number.isFinite) || Math.abs(jam[0] - 3.4) > 1 || Math.abs(jam[1] - 6.5) > 1) {
    return badRequest('The jam needs a position in Lagos.');
  }
  const m = q.get('mode') as TravelMode | null;
  const mode = m && MODES.includes(m) ? m : 'ride';

  const { traffic } = await trafficForTrip(a, b, minuteOfDay, nowMinute);
  return json(reroute({ from: a, to: b, minuteOfDay, jam: jam as LngLat, mode, brt: q.get('brt') !== '0' }, traffic), 200, { 'cache-control': 'no-store' });
}
