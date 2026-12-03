import type { DayLeg, DayResponse, DayTotal, DayWay, Money, TripOption } from '../shared/types.js';
import { PLACE_BY_ID, PRICES } from './data/network.js';
import { clock, naira, plan, roadKm } from './planner.js';

/** Value of a minute in naira, the same balance the trip planner uses. */
const NAIRA_PER_MINUTE = 30;
/** Finding parking and walking to the door, each time you drive yourself. */
const PARK_MINUTES = 10;
const PARKING_PER_STOP = 500;

const mid = (m: Money) => (m.min + m.max) / 2;
const round100 = (n: number) => Math.round(n / 100) * 100;
const add = (a: Money, b: Money): Money => ({ min: a.min + b.min, max: a.max + b.max, estimate: a.estimate || b.estimate });
const fixed = (n: number): Money => ({ min: round100(n), max: round100(n), estimate: true });

export interface DayInput {
  stops: string[];
  startMinute: number;
  stayMinutes: number;
  brt?: boolean;
}

/**
 * A day of stops done four ways: public transport for every leg, a ride-hail
 * for every leg, one self-drive car for the day, or a car with a driver.
 * Each leg is planned for the hour you'd actually be on it.
 */
export function planDay({ stops: ids, startMinute, stayMinutes, brt = true }: DayInput): DayResponse {
  const stops = ids.map((id) => {
    const p = PLACE_BY_ID.get(id);
    if (!p) throw new Error(`Unknown place ${id}`);
    return p;
  });

  const legs: DayLeg[] = [];
  let t = startMinute;
  for (let i = 0; i + 1 < stops.length; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    const p = plan({ from: a.id, to: b.id, minuteOfDay: t, prefer: 'best', brt });
    const ride = p.options.find((o) => o.mode === 'ride')!;
    const rental = p.options.find((o) => o.mode === 'rental')!;
    const transit = p.options.find((o) => o.mode !== 'ride' && o.mode !== 'rental') ?? ride;
    legs.push({ from: a, to: b, departAt: clock(t), km: Math.round(roadKm(a, b) * 10) / 10, transit, ride, driveMinutes: rental.minutes + PARK_MINUTES });
    // The day runs on road time: you leave the next stop after your stay there
    t += ride.minutes + stayMinutes;
  }

  const km = legs.reduce((s, l) => s + l.km, 0);
  const fuel = (km * PRICES.rentalLitresPer100km * PRICES.petrolPerLitre) / 100;
  const parking = PARKING_PER_STOP * legs.length;
  const sum = (pick: (l: DayLeg) => TripOption) => legs.reduce((m, l) => add(m, pick(l).cost), { min: 0, max: 0, estimate: false } as Money);
  const legCount = `${legs.length} ${legs.length === 1 ? 'trip' : 'trips'}`;

  const totals: DayTotal[] = [
    {
      way: 'transit',
      title: 'Public transport',
      minutes: legs.reduce((s, l) => s + l.transit.minutes, 0),
      cost: sum((l) => l.transit),
      breakdown: [`${legCount} by BRT, train, danfo or keke`, 'Fares are ranges'],
    },
    {
      way: 'ride',
      title: 'Ride-hail every trip',
      minutes: legs.reduce((s, l) => s + l.ride.minutes, 0),
      cost: sum((l) => l.ride),
      breakdown: [`${legCount}, each with its own pickup wait`, 'Rush-hour pricing where it applies'],
    },
    {
      way: 'selfDrive',
      title: 'Rent a car for the day',
      minutes: legs.reduce((s, l) => s + l.driveMinutes, 0),
      cost: fixed(PRICES.rentalFromPerDay + fuel + parking),
      breakdown: [`Car from ${naira(PRICES.rentalFromPerDay)} a day`, `About ${naira(fuel)} fuel for ${Math.round(km)} km`, `About ${naira(parking)} parking`],
    },
    {
      way: 'withDriver',
      title: 'Car with a driver',
      minutes: legs.reduce((s, l) => s + l.driveMinutes - PARK_MINUTES + 2, 0),
      cost: fixed(PRICES.rentalFromPerDay + PRICES.driverPerDay + fuel + parking),
      breakdown: [`Car from ${naira(PRICES.rentalFromPerDay)} plus a driver from ${naira(PRICES.driverPerDay)}`, `About ${naira(fuel)} fuel`, 'Dropped at every door, no parking hunt'],
    },
  ];
  for (const x of totals) x.minutes = Math.round(x.minutes);

  const score = (x: DayTotal) => x.minutes * NAIRA_PER_MINUTE + mid(x.cost);
  const pick = [...totals].sort((a, b) => score(a) - score(b))[0];
  const cheapest = [...totals].sort((a, b) => mid(a.cost) - mid(b.cost) || a.minutes - b.minutes)[0];
  const by = (w: DayWay) => totals.find((x) => x.way === w)!;

  return {
    stops,
    startAt: clock(startMinute),
    stayMinutes,
    km: Math.round(km * 10) / 10,
    legs,
    totals,
    pick: pick.way,
    cheapest: cheapest.way,
    headline: pick.title,
    reason: explainDay(pick, by, legs.length),
    rentVsRide: rentVsRide(by('ride'), by('selfDrive'), legs.length, fuel + parking),
  };
}

/** The question Hop was built for: you'd take rides all day, so would one car be cheaper? */
function rentVsRide(ride: DayTotal, car: DayTotal, trips: number, carRunning: number): DayResponse['rentVsRide'] {
  const rideCost = mid(ride.cost);
  const carCost = mid(car.cost);
  const perRide = rideCost / trips;
  const perCarTrip = carRunning / trips;
  const breakEvenTrips = perRide > perCarTrip ? Math.ceil(PRICES.rentalFromPerDay / (perRide - perCarTrip)) : null;
  const saving = round100(Math.abs(rideCost - carCost));
  if (carCost < rideCost) {
    return { winner: 'rent', saving, breakEvenTrips, summary: `Rent. ${trips} ride-hails cost about ${naira(rideCost)}; one car for the day is about ${naira(carCost)}, ${naira(saving)} less.` };
  }
  const more = breakEvenTrips && breakEvenTrips > trips ? ` Renting pays off from about ${breakEvenTrips} trips like these in a day.` : '';
  return { winner: 'ride', saving, breakEvenTrips, summary: `Ride-hail. ${trips} ${trips === 1 ? 'ride costs' : 'rides cost'} about ${naira(rideCost)}, ${naira(saving)} less than a car for the day.${more}` };
}

function explainDay(pick: DayTotal, by: (w: DayWay) => DayTotal, trips: number): string {
  const ride = by('ride');
  const transit = by('transit');
  const car = by('selfDrive');
  const rideCost = mid(ride.cost);
  if (pick.way === 'selfDrive' || pick.way === 'withDriver') {
    const saved = round100(rideCost - mid(pick.cost));
    return saved > 0
      ? `${trips} ride-hails come to about ${naira(rideCost)}. ${pick.way === 'selfDrive' ? 'One car for the day' : 'A car with a driver'} is about ${naira(mid(pick.cost))}, so it saves about ${naira(saved)}, and the car waits for you at every stop.`
      : `It costs about ${naira(-saved)} more than ride-hailing, but it saves time on ${trips} pickups and the car waits for you at every stop.`;
  }
  if (pick.way === 'ride') {
    const extra = round100(mid(car.cost) - rideCost);
    return extra > 0
      ? `With ${trips} ${trips === 1 ? 'trip' : 'trips'}, ride-hailing is about ${naira(extra)} cheaper than renting a car for the day. Add more stops and renting starts to win.`
      : `Ride-hailing is the simplest way through this day.`;
  }
  const saved = round100(rideCost - mid(transit.cost));
  const slower = transit.minutes - ride.minutes;
  return `Public transport costs about ${naira(mid(transit.cost))} for the whole day, about ${naira(saved)} less than ride-hailing${slower > 0 ? `, for about ${slower} more minutes on the road` : ''}.`;
}

