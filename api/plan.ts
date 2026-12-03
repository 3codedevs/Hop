import type { Prefer } from '../shared/types.js';
import { PLACE_BY_ID } from '../server/data/network.js';
import { badRequest, json, lagosMinuteNow, parseClock } from '../server/http.js';
import { trafficForTrip } from '../server/liveTraffic.js';
import { plan } from '../server/planner.js';

const PREFS: Prefer[] = ['best', 'cheapest', 'fastest'];

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const from = q.get('from') ?? '';
  const to = q.get('to') ?? '';
  const a = PLACE_BY_ID.get(from);
  const b = PLACE_BY_ID.get(to);
  if (!a || !b) return badRequest('Choose a start and a destination from the list.');
  if (from === to) return badRequest('Your start and destination are the same place.');

  const nowMinute = lagosMinuteNow();
  const t = q.get('t');
  const minuteOfDay = t ? parseClock(t) : nowMinute;
  if (minuteOfDay === null) return badRequest('Leave time must look like 08:30.');

  const p = q.get('prefer') as Prefer | null;
  const prefer = p && PREFS.includes(p) ? p : 'best';

  const { traffic, source, delayMinutes } = await trafficForTrip(a, b, minuteOfDay, nowMinute);
  return json(plan({ from, to, minuteOfDay, prefer, brt: q.get('brt') !== '0' }, traffic, { source, delayMinutes }), 200, {
    'cache-control': source === 'simulated' ? 'public, s-maxage=60' : 'public, s-maxage=120',
  });
}
