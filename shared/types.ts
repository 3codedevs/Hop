export type TravelMode = 'brt' | 'rail' | 'danfo' | 'keke' | 'ride' | 'rental' | 'walk';
export type LngLat = [number, number];
export type Side = 'mainland' | 'island';
export type Prefer = 'best' | 'cheapest' | 'fastest';
export type TrafficLevel = 'clear' | 'moderate' | 'heavy' | 'gridlock';

export interface Place {
  id: string;
  name: string;
  area: string;
  lngLat: LngLat;
  side: Side;
}

export interface Money {
  min: number;
  max: number;
  /** True when the price is a range we estimate, not a fixed fare. */
  estimate: boolean;
}

export interface Leg {
  mode: TravelMode;
  /** Line colour for BRT and rail legs (each line has its own). */
  color?: string;
  from: string;
  to: string;
  /** Place ids, when the leg starts or ends at a known stop. */
  fromId?: string;
  toId?: string;
  minutes: number;
  cost: Money | null;
  /** BRT legs on the bus-only lane, which danfos and cars aren't allowed to use. */
  ownLane?: boolean;
  instruction: string;
  detail?: string;
  path: LngLat[];
}

export interface TripOption {
  id: string;
  mode: TravelMode;
  title: string;
  minutes: number;
  cost: Money;
  legs: Leg[];
  arriveAt: string;
  tags: ('best' | 'cheapest' | 'fastest')[];
  note: string;
}

export interface Car {
  id: string;
  name: string;
  year: number;
  image?: string;
  /** Required for Creative Commons photos. */
  photoCredit?: string;
  kind: 'Sedan' | 'Hatchback' | 'SUV' | 'Bus';
  source: 'Owner-listed' | 'Partner fleet';
  owner: string;
  rating: number;
  trips: number;
  placeId: string;
  pricePerDay: number;
  /** Extra per day for a chauffeur. */
  driverPerDay: number;
  deposit: number;
  transmission: 'Automatic' | 'Manual';
  seats: number;
  litresPer100km: number;
  features: string[];
  /** Only offered with a driver. */
  driverOnly?: boolean;
}

export interface CarsResponse {
  petrolPerLitre: number;
  cars: (Car & { area: string })[];
}

export interface Landmark {
  name: string;
  lngLat: LngLat;
  kind: 'bridge' | 'market' | 'landmark';
}

export interface NetworkResponse {
  at: string;
  lines: { id: string; mode: 'brt' | 'rail' | 'danfo'; name: string; color: string; path: LngLat[] }[];
  stations: { id: string; name: string; lngLat: LngLat; modes: ('brt' | 'rail')[] }[];
  landmarks: Landmark[];
  traffic: { path: LngLat[]; level: TrafficLevel }[];
  corridors: Corridor[];
}

export interface Corridor {
  id: string;
  name: string;
  from: string;
  to: string;
  path: LngLat[];
  /** Travel each way at this time: towards `to`, then back towards `from`. */
  ways: { toward: string; toId: string; fromId: string; level: TrafficLevel; minutes: number }[];
}

/** Where traffic comes from: Hop's own model, or a live provider. */
export type TrafficSource = 'simulated' | 'google';

export interface PlanResponse {
  from: Place;
  to: Place;
  departAt: string;
  prefer: Prefer;
  distanceKm: number;
  traffic: {
    level: TrafficLevel;
    label: string;
    source: TrafficSource;
    /** Extra minutes by car because of traffic, when a live provider measured it. */
    delayMinutes?: number;
  };
  headline: string;
  reason: string;
  options: TripOption[];
}

export interface RerouteResponse {
  /** Clock time at the place where you can change route. */
  at: string;
  from: Place;
  to: Place;
  jam: { lngLat: LngLat; near: string };
  /** Extra minutes the jam adds to a road trip through it. */
  delayMinutes: number;
  best: TripOption;
  others: TripOption[];
  /** Minutes from here the way you're going, on a normal day without the jam. */
  usualMinutes: number | null;
}

export interface LeaveResponse {
  /** The leave time you asked about. */
  asked: string;
  slots: { t: string; minutes: number; arriveAt: string; title: string }[];
}

/** The four ways to do a day of stops. */
export type DayWay = 'transit' | 'ride' | 'selfDrive' | 'withDriver';

export interface DayLeg {
  from: Place;
  to: Place;
  departAt: string;
  km: number;
  /** The best public-transport way and the ride-hail for this leg, at its leave time. */
  transit: TripOption;
  ride: TripOption;
  /** Driving time in your own car (rented), parking included. */
  driveMinutes: number;
}

export interface DayTotal {
  way: DayWay;
  title: string;
  /** Time on the road across the day. */
  minutes: number;
  cost: Money;
  /** What goes into the cost, in plain words. */
  breakdown: string[];
}

export interface DayResponse {
  stops: Place[];
  startAt: string;
  /** Minutes spent at each stop in between. */
  stayMinutes: number;
  km: number;
  legs: DayLeg[];
  totals: DayTotal[];
  /** Hop's pick across the day, weighing time against money. */
  pick: DayWay;
  cheapest: DayWay;
  headline: string;
  reason: string;
  /** If you'd ride-hail anyway: does one car for the day beat it? */
  rentVsRide: {
    winner: 'rent' | 'ride';
    /** How much the winner saves, ₦. */
    saving: number;
    /** Trips like these in a day from which renting pays off. */
    breakEvenTrips: number | null;
    summary: string;
  };
}

export interface ArriveResponse {
  /** When you must arrive. */
  by: string;
  /** The latest leave time that still gets you there, with a few minutes spare. */
  leaveAt: string;
  arriveAt: string;
  minutes: number;
  title: string;
  /** Minutes to spare if the trip runs to plan. */
  spareMinutes: number;
}

export interface AirportResponse {
  landAt: string;
  flight: 'domestic' | 'international';
  /** When you're likely through arrivals and ready to go. */
  outAt: string;
  /** Minutes from landing to the kerb. */
  clearMinutes: number;
  plan: PlanResponse;
  /** A driver waiting at arrivals with your name, booked ahead. */
  meet: TripOption;
  advice: string;
}
