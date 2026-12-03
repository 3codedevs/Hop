import type { AirportResponse, ArriveResponse, Prefer, TripOption } from '../shared/types.js';
import { PLACE_BY_ID, PRICES } from './data/network.js';
import { clock, naira, plan, roadKm } from './planner.js';

/** Arrive this many minutes early, so a slow danfo doesn't make you late. */
const BUFFER = 5;
const STEP = 5;

/** The latest leave time whose best option still arrives before `by`, scanning back up to four hours. */
export function arriveBy(from: string, to: string, by: number, prefer: Prefer, brt = true): ArriveResponse | null {
  for (let m = by - BUFFER; m >= Math.max(0, by - 240); m -= STEP) {
    const best = plan({ from, to, minuteOfDay: m, prefer, brt }).options[0];
    if (m + best.minutes <= by - BUFFER) {
      return { by: clock(by), leaveAt: clock(m), arriveAt: best.arriveAt, minutes: best.minutes, title: best.title, spareMinutes: by - (m + best.minutes) };
    }
  }
  return null;
}

/** Landing to the kerb: bags, immigration and the walk out, on a normal day at Murtala Muhammed. */
const CLEAR = { domestic: 25, international: 60 } as const;

export function airportArrival(to: string, landMinute: number, flight: 'domestic' | 'international', brt = true): AirportResponse {
  const clearMinutes = CLEAR[flight];
  const out = landMinute + clearMinutes;
  const p = plan({ from: 'airport', to, minuteOfDay: out % 1440, prefer: 'best', brt });
  const dest = PLACE_BY_ID.get(to)!;
  const airport = PLACE_BY_ID.get('airport')!;

  // Ride-hail from the airport: the toll and parking get passed on, and you wait at the pickup point
  const ride = p.options.find((o) => o.mode === 'ride');
  if (ride) {
    ride.cost = { ...ride.cost, min: ride.cost.min + PRICES.airportRideExtra, max: ride.cost.max + PRICES.airportRideExtra };
    ride.minutes += 5;
    ride.arriveAt = clock(out + ride.minutes);
    ride.legs[0] = { ...ride.legs[0], cost: ride.cost, minutes: ride.minutes, detail: `Pickup point outside arrivals · airport toll and parking passed on, about ${naira(PRICES.airportRideExtra)}` };
  }

  const drive = p.options.find((o) => o.mode === 'rental')!;
  const km = roadKm(airport, dest);
  const meetCost = Math.round((PRICES.airportMeetBase + PRICES.airportMeetPerKm * km) / 100) * 100;
  const meetMinutes = Math.max(1, drive.minutes - 3);
  const meet: TripOption = {
    id: 'meet',
    mode: 'rental',
    title: 'Driver meets you at arrivals',
    minutes: meetMinutes,
    cost: { min: meetCost, max: meetCost, estimate: true },
    legs: [{ ...drive.legs[0], minutes: meetMinutes, cost: { min: meetCost, max: meetCost, estimate: true }, instruction: `Your driver takes you to ${dest.name}`, detail: 'Booked ahead · waiting with your name at the exit, and tracks your flight if it lands late' }],
    arriveAt: clock(out + meetMinutes),
    tags: [],
    note: 'Fixed price, no surge, no waiting at the pickup point.',
  };

  const late = out % 1440 >= 21 * 60 || out % 1440 < 5 * 60;
  const rideCost = ride ? (ride.cost.min + ride.cost.max) / 2 : Infinity;
  const gap = Math.round((meetCost - rideCost) / 100) * 100;
  let advice: string;
  if (late) advice = `You’re out around ${clock(out)}, late at night. Book the driver: about ${naira(meetCost)} fixed, waiting at the exit, so you’re not hunting for a ride in the dark.`;
  else if (gap <= 1500) advice = `Book the driver. At about ${naira(meetCost)} fixed, it costs about the same as a ride-hail from the airport, and nobody keeps you waiting at the pickup point.`;
  else advice = `A ride-hail is about ${naira(gap)} cheaper than a booked driver. Book the driver only if you have lots of luggage or your flight often runs late.`;

  return { landAt: clock(landMinute), flight, outAt: clock(out), clearMinutes, plan: p, meet, advice };
}
