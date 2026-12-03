import type { Prefer } from '../shared/types.js';
import { arriveBy } from '../server/arrive.js';
import { PLACE_BY_ID } from '../server/data/network.js';
import { badRequest, json, parseClock } from '../server/http.js';

const PREFS: Prefer[] = ['best', 'cheapest', 'fastest'];

/** GET /api/arrive?from=yaba&to=vi&by=09:00 → the latest time you can leave. */
export function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const from = q.get('from') ?? '';
  const to = q.get('to') ?? '';
  if (!PLACE_BY_ID.has(from) || !PLACE_BY_ID.has(to) || from === to) return badRequest('Choose two different places from the list.');
  const by = parseClock(q.get('by') ?? '');
  if (by === null) return badRequest('Arrival time must look like 09:00.');
  const p = q.get('prefer') as Prefer | null;
  const result = arriveBy(from, to, by, p && PREFS.includes(p) ? p : 'best', q.get('brt') !== '0');
  if (!result) return badRequest('That’s too early to make it in time. Try a later arrival.');
  return json(result, 200, { 'cache-control': 'public, s-maxage=600' });
}
