import type { LeaveResponse, Prefer } from '../shared/types.js';
import { PLACE_BY_ID } from '../server/data/network.js';
import { badRequest, json, parseClock } from '../server/http.js';
import { clock, plan } from '../server/planner.js';

const PREFS: Prefer[] = ['best', 'cheapest', 'fastest'];
const STEP = 15;

/**
 * Door-to-door time for leaving at each quarter hour around your leave time,
 * from 90 minutes before to 2.5 hours after. Uses Hop’s own traffic model, so a
 * scan of 17 times never spends live-traffic calls.
 */
export function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const from = q.get('from') ?? '';
  const to = q.get('to') ?? '';
  if (!PLACE_BY_ID.has(from) || !PLACE_BY_ID.has(to) || from === to) return badRequest('Choose two different places from the list.');
  const at = parseClock(q.get('t') ?? '');
  if (at === null) return badRequest('Leave time must look like 08:30.');
  const p = q.get('prefer') as Prefer | null;
  const prefer = p && PREFS.includes(p) ? p : 'best';

  const start = Math.max(0, Math.floor(at / STEP) * STEP - 90);
  const slots: LeaveResponse['slots'] = [];
  for (let m = start; m <= Math.min(1439, start + 240); m += STEP) {
    const best = plan({ from, to, minuteOfDay: m, prefer, brt: q.get('brt') !== '0' }).options[0];
    slots.push({ t: clock(m), minutes: best.minutes, arriveAt: best.arriveAt, title: best.title });
  }
  return json({ asked: clock(at), slots } satisfies LeaveResponse, 200, { 'cache-control': 'public, s-maxage=600' });
}
