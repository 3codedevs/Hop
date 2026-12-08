import { PLACE_BY_ID } from '../server/data/network.js';
import { planDay } from '../server/day.js';
import { badRequest, json, parseClock } from '../server/http.js';

/** GET /api/day?stops=ikeja,yaba,vi,lekki-phase-1&t=09:00&stay=60 */
export function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const stops = (q.get('stops') ?? '').split(',').filter(Boolean);
  if (stops.length < 2) return badRequest('Add at least two stops.');
  if (stops.length > 8) return badRequest('A day can have up to eight stops.');
  if (stops.some((id) => !PLACE_BY_ID.has(id))) return badRequest('Choose every stop from the list.');
  if (stops.some((id, i) => i > 0 && id === stops[i - 1])) return badRequest('Two stops in a row are the same place.');
  const start = parseClock(q.get('t') ?? '');
  if (start === null) return badRequest('Start time must look like 09:00.');
  const stay = Number(q.get('stay') ?? 60);
  if (!Number.isFinite(stay) || stay < 0 || stay > 480) return badRequest('Time at each stop must be between 0 and 8 hours.');
  return json(planDay({ stops, startMinute: start, stayMinutes: stay, brt: q.get('brt') !== '0' }), 200, { 'cache-control': 'public, s-maxage=600' });
}
