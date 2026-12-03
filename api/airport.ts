import { airportArrival } from '../server/arrive.js';
import { PLACE_BY_ID } from '../server/data/network.js';
import { badRequest, json, parseClock } from '../server/http.js';

/** GET /api/airport?to=lekki-phase-1&land=18:40&flight=domestic */
export function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const to = q.get('to') ?? '';
  if (!PLACE_BY_ID.has(to) || to === 'airport') return badRequest('Choose where you’re going from the list.');
  const land = parseClock(q.get('land') ?? '');
  if (land === null) return badRequest('Landing time must look like 18:40.');
  const flight = q.get('flight') === 'international' ? 'international' : 'domestic';
  return json(airportArrival(to, land, flight, q.get('brt') !== '0'), 200, { 'cache-control': 'public, s-maxage=600' });
}
