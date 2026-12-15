import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronLeft, Flag, Pause, Play, Route, TriangleAlert } from 'lucide-react';
import type { Leg, LngLat, Place, RerouteResponse } from '../../../shared/types';
import { Link } from '../../components/Link';
import { navigate } from '../../lib/router';
import { EASE, MODE_META } from '../../lib/ui';
import { brtParam, usePlaces, usePlan } from '../api';
import { duration } from '../format';
import { nearestPlace } from '../geo';
import { HopMap, type MapPoint } from '../HopMap';
import { buildTrack, jamCost, kmAt, legAt, minutesAt, placeJam, positionAt, remaining, splice, travelled, type Delay } from '../liveTrip';
import { HomeSafeCard, HomeSafeDialog, SafetyBar } from '../features/HomeSafe';
import { advance, waiting, type SafeCheck } from '../features/homeSafeCheck';
import { MapLayout } from '../MapLayout';
import { isPrefer, planPath } from '../paths';
import { logTrip, toast, useCowry } from '../store';

/** Trip minutes per real second at each speed. 60× means one minute of trip a second. */
const SPEEDS = [30, 60, 120] as const;
const TICK_MS = 100;

const toMinute = (c: string) => {
  const [h, m] = c.split(':').map(Number);
  return h * 60 + m;
};
const clock = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

interface Jam {
  lngLat: LngLat;
  km: number;
  near: string;
  /** The stop before the jam where you can still change route. */
  stop: Place | null;
  stopKm: number;
  status: 'checking' | 'ask' | 'none' | 'error';
  reroute?: RerouteResponse;
  /** Minutes from the stop to the destination if you stay on your way. */
  stay: number;
  /** Minutes the jam adds to your way. */
  cost: number;
  /** How you're travelling at the stop. */
  mode: Leg['mode'];
  /** The new route's minutes, on the same footing as your trip's own times. */
  bestMinutes: number;
  /** Scales the server's minutes to your trip's (see reportJam). */
  scale: number;
  saved: number;
}

export function TripScreen({ params }: { params: URLSearchParams }) {
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const t = params.get('t') ?? '';
  const p = params.get('prefer');
  const prefer = isPrefer(p) ? p : 'best';
  const optId = params.get('opt');
  const query = useMemo(() => (from && to && t ? { from, to, t, prefer } : null), [from, to, t, prefer]);
  const { data: plan, error } = usePlan(query);
  const { data: places = [] } = usePlaces();
  const cowry = useCowry();
  const option = plan?.options.find((o) => o.id === optId) ?? plan?.options[0];

  // The plan's legs until a reroute replaces them
  const [newLegs, setLegs] = useState<Leg[] | null>(null);
  const legs = newLegs ?? option?.legs ?? null;
  const [delays, setDelays] = useState<Delay[]>([]);
  const [ghost, setGhost] = useState<LngLat[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(60);
  const [jam, setJam] = useState<Jam | null>(null);
  const [jamDone, setJamDone] = useState(false);
  const [stayed, setStayed] = useState<Jam | null>(null);
  const [avoided, setAvoided] = useState<LngLat | null>(null);
  const [saved, setSaved] = useState(0);
  const [rerouted, setRerouted] = useState(false);
  const [safe, setSafe] = useState<SafeCheck | null>(null);
  const [safeSetup, setSafeSetup] = useState(false);

  const track = useMemo(() => (legs ? buildTrack(legs, delays) : null), [legs, delays]);
  const depart = plan ? toMinute(plan.departAt) : 0;
  const arrived = !!track && elapsed >= track.totalMinutes;
  const deciding = jam?.status === 'checking' || jam?.status === 'ask' || jam?.status === 'none' || jam?.status === 'error';
  const km = track ? kmAt(track, Math.min(elapsed, track.totalMinutes)) : 0;
  const here = track ? positionAt(track, km) : null;
  // Where the phone last shared its location, for the home-safe check's message
  const lastNear = useMemo(() => (track ? nearestPlace(positionAt(track, km), places)?.place.name : undefined), [track, km, places]);
  const legIndex = track ? legAt(track, km) : 0;
  const trail = useMemo(() => (track ? travelled(track, km) : []), [track, km]);
  const now = depart + elapsed;

  // Home-safe check: moves on by the clock alone, never by GPS. The phone's last
  // shared location only goes into the contact's message.
  const advanced = safe && track ? advance(safe, now, depart + track.totalMinutes) : null;
  const check =
    advanced?.status === 'alerted' && !advanced.lastSeen && lastNear
      ? { ...advanced, lastSeen: { near: lastNear, at: Math.min(now, advanced.homeBy + advanced.waitMin) } }
      : advanced;
  const set = (change: Partial<SafeCheck>) => check && setSafe({ ...check, ...change });
  const safeActions = {
    onHome: () => set({ status: 'home' }),
    onPause: () => set({ status: 'paused' }),
    onResume: () => set({ status: 'watching' }),
    onOff: () => {
      setSafe(null);
      toast('Home-safe check turned off.');
    },
    onSnooze: () => set({ homeBy: Math.ceil(now) + 15, status: 'watching' }),
    onClear: () => set({ status: 'cleared' }),
  };

  // After arrival the clock keeps going while the home-safe check waits for "I'm home"
  const running = playing && (!arrived || waiting(check)) && !deciding && !!track && !safeSetup;

  // The clock: trip minutes go by at the chosen speed
  const onTick = useRef<() => void>(() => {});
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setElapsed((e) => e + (TICK_MS / 1000) * (speed / 60));
      onTick.current();
    }, TICK_MS);
    return () => clearInterval(id);
  }, [running, speed]);

  // Report a jam ahead, then ask the server for the best way on from the stop before it
  const reportJam = async () => {
    if (!track || !plan || jam?.status === 'checking') return;
    const spot = placeJam(track, km, places, [plan.from.id, plan.to.id]);
    if (!spot) {
      setJamDone(true); // don't keep trying on every tick
      toast('Nothing on the road ahead to report. You’re nearly there.');
      return;
    }
    const lngLat = positionAt(track, spot.jamKm);
    const jamLeg = track.legs[legAt(track, spot.jamKm)];
    const base: Jam = {
      lngLat,
      km: spot.jamKm,
      near: nearestPlace(lngLat, places)?.place.name ?? 'the road ahead',
      stop: spot.stop,
      stopKm: spot.stopKm,
      status: spot.stop ? 'checking' : 'none',
      stay: track.totalMinutes - minutesAt(track, spot.stopKm),
      cost: jamCost(jamLeg.mode, 28),
      mode: track.legs[legAt(track, spot.stopKm)].mode,
      bestMinutes: 0,
      scale: 1,
      saved: 0,
    };
    setJam(base);
    setJamDone(true);
    if (!spot.stop) return;

    const stopLeg = track.legs[legAt(track, spot.stopKm)];
    const at = clock(depart + minutesAt(track, spot.stopKm));
    const qs = new URLSearchParams({ from: spot.stop.id, to: plan.to.id, t: at, jam: `${lngLat[0].toFixed(5)},${lngLat[1].toFixed(5)}`, mode: stopLeg.mode });
    try {
      const res = await fetch(`/api/reroute?${qs}${brtParam(cowry)}`);
      if (!res.ok) throw new Error();
      const r = (await res.json()) as RerouteResponse;
      const cost = jamCost(jamLeg.mode, r.delayMinutes);
      // Compare like with like: the server's usual time from this stop is set equal to what's left
      // of your trip, and the new route is scaled the same way, so the saving is the jam's doing
      const scale = r.usualMinutes ? Math.min(1.6, Math.max(0.6, base.stay / r.usualMinutes)) : 1;
      const bestMinutes = Math.round(r.best.minutes * scale);
      const stay = base.stay + cost;
      setJam({ ...base, near: r.jam.near, reroute: r, cost, stay, bestMinutes, scale, saved: Math.round(stay - bestMinutes), status: 'ask' });
    } catch {
      setJam({ ...base, status: 'error' });
    }
  };

  // Demo: about a fifth of the way in, a jam appears on the road ahead
  useEffect(() => {
    onTick.current = () => {
      if (!track || jamDone || arrived) return;
      if (track.totalMinutes >= 12 && elapsed > track.totalMinutes * 0.2) void reportJam();
    };
  });

  // Staying: you crawl through the jam, and the arrival time moves to match
  const stayOn = () => {
    if (!jam) return;
    if (jam.cost > 0) setDelays((d) => [...d, { km: jam.km, minutes: jam.cost }]);
    setStayed(jam);
    setJam(null);
  };

  const takeNewRoute = () => {
    if (!jam?.reroute || !jam.stop || !track) return;
    setGhost(remaining(track, jam.stopKm));
    const same = sameRide(jam);
    const next = jam.reroute.best.legs.map((l, i) => ({
      ...l,
      minutes: l.minutes * jam.scale,
      detail: i > 0 ? l.detail : same ? `Rerouted round the jam near ${jam.near}` : `Round the jam near ${jam.near} · ${l.detail ?? ''}`.replace(/ · $/, ''),
    }));
    setLegs(splice(track, jam.stopKm, jam.stop, next));
    setAvoided(jam.lngLat);
    setDelays([]);
    setSaved((s) => s + Math.max(0, jam.saved));
    setRerouted(true);
    setStayed(null);
    setJam(null);
    toast(`New route. You’ll arrive about ${jam.saved} min sooner.`);
  };

  // Arrival: keep a record in Trips
  const logged = useRef(false);
  useEffect(() => {
    if (!arrived || logged.current || !plan || !track || !option) return;
    logged.current = true;
    logTrip({
      id: `${Date.now()}`,
      from: plan.from.id,
      to: plan.to.id,
      fromName: plan.from.name,
      toName: plan.to.name,
      title: rerouted ? `${option.title}, rerouted` : option.title,
      departAt: plan.departAt,
      arriveAt: clock(depart + track.totalMinutes),
      minutes: Math.round(track.totalMinutes),
      savedMinutes: saved,
      rerouted,
      on: new Date().toISOString(),
    });
  }, [arrived, plan, track, option, depart, rerouted, saved]);

  const points = useMemo<MapPoint[]>(() => (plan ? [{ lngLat: plan.from.lngLat, kind: 'from' }, { lngLat: plan.to.lngLat, kind: 'to' }] : []), [plan]);
  const shownJam = jam?.lngLat ?? stayed?.lngLat ?? avoided;
  const proposal = useMemo(() => (jam?.status === 'ask' && worthIt(jam) && jam.reroute ? jam.reroute.best.legs.flatMap((l) => l.path) : undefined), [jam]);
  const back = planPath({ from, to, t, prefer, opt: optId ?? undefined });

  if (error) {
    return (
      <div className="mx-auto max-w-md p-6">
        <p className="text-[15px]">{error}</p>
        <Link to="/app" className="mt-3 inline-flex min-h-11 items-center text-[14px] font-medium text-signal-deep">Plan another trip</Link>
      </div>
    );
  }

  const left = track ? Math.max(0, track.totalMinutes - elapsed) : 0;
  const leg = track?.legs[legIndex];
  const nextLeg = track?.legs[legIndex + 1];
  const pct = track ? Math.min(100, (km / Math.max(0.01, track.totalKm)) * 100) : 0;

  return (
    <MapLayout
      initialSnap="half"
      map={(padding) => <HopMap legs={legs ?? undefined} points={points} time={t} padding={padding} view="clean" trail={trail} ghost={ghost} proposal={proposal} vehicle={here} jam={shownJam} />}
      header={
        <div className="flex items-start gap-2">
          <Link to={back} aria-label="End trip and go back" className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5">
            <ChevronLeft className="h-5 w-5" />
          </Link>
          {track && plan ? (
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-baseline justify-between gap-3">
                <div className="num text-[30px] leading-none font-light tracking-[-0.02em]">{arrived ? 'Arrived' : `Arrive ${clock(depart + track.totalMinutes)}`}</div>
                <div className="num shrink-0 text-[13px] text-muted">{clock(arrived && !safe ? depart + track.totalMinutes : now)}</div>
              </div>
              <div className="num mt-1.5 text-[13px] text-muted">
                {arrived ? `${plan.to.name} · ${duration(Math.round(track.totalMinutes))}` : `${duration(Math.max(1, Math.round(left)))} · ${(track.totalKm - km).toFixed(1)} km left`}
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-ink/8" role="progressbar" aria-label="Trip progress" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-signal transition-[width] duration-100" style={{ width: `${pct}%` }} />
              </div>
            </div>
          ) : (
            <div className="h-16 flex-1 animate-pulse rounded-xl bg-ink/6" />
          )}
        </div>
      }
      footer={
        jam && jam.status !== 'checking' ? (
          <JamActions jam={jam} onTake={takeNewRoute} onStay={stayOn} />
        ) : track && !arrived ? (
          <div className="grid grid-cols-[auto_auto_1fr] gap-2">
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              aria-label={playing ? 'Pause the demo drive' : 'Resume the demo drive'}
              className="grid h-13 w-13 place-items-center rounded-full bg-surface ring-1 ring-line hover:ring-ink/40"
            >
              {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
              aria-label={`Demo speed ${speed} times. Change speed`}
              className="num h-13 min-w-13 rounded-full bg-surface px-3 text-[14px] font-medium ring-1 ring-line hover:ring-ink/40"
            >
              {speed}×
            </button>
            <button
              type="button"
              onClick={() => void reportJam()}
              disabled={deciding}
              className="hop-press inline-flex h-13 items-center justify-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-paper disabled:opacity-40"
            >
              <Flag className="h-4 w-4" /> Report a jam ahead
            </button>
          </div>
        ) : arrived ? (
          <div className="grid grid-cols-2 gap-2">
            <Link to="/app/trips" className="inline-flex h-13 items-center justify-center rounded-full bg-surface text-[15px] font-medium ring-1 ring-line">See your trips</Link>
            <Link to="/app" className="inline-flex h-13 items-center justify-center rounded-full bg-signal text-[15px] font-semibold text-[#0E0F0C]">Plan another</Link>
          </div>
        ) : undefined
      }
    >
      {!track || !plan ? (
        <div className="animate-pulse space-y-3">
          <div className="h-28 rounded-[22px] bg-ink/10" />
          <div className="h-16 rounded-[18px] bg-ink/6" />
        </div>
      ) : (
        <>
          <AnimatePresence mode="popLayout">
            {jam && <JamCard key={jam.km} jam={jam} depart={depart} track={track} />}
          </AnimatePresence>

          {arrived ? (
            <ArrivedCard name={plan.to.name} minutes={Math.round(track.totalMinutes)} saved={saved} rerouted={rerouted} />
          ) : (
            leg && (
              <div className="rounded-[22px] bg-night p-5 text-[#EDEBE6]">
                <div className="text-[13px] text-[#EDEBE6]/60">Now</div>
                <div className="mt-1 flex items-start gap-3">
                  <LegIcon leg={leg} />
                  <div className="min-w-0">
                    <div className="font-serif text-[22px] leading-tight">{leg.instruction}</div>
                    {leg.detail && <div className="mt-1 text-[13px] leading-snug text-[#EDEBE6]/65">{leg.detail}</div>}
                    {leg.ownLane && <div className="mt-2 inline-flex rounded-full bg-[#FF5A1F]/20 px-2 py-0.5 text-[12px] font-medium text-[#FF8A5B]">BRT-only lane · no danfos or cars</div>}
                  </div>
                </div>
                {nextLeg && (
                  <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 text-[14px] text-[#EDEBE6]/80">
                    <span className="text-[#EDEBE6]/50">Then</span> {nextLeg.instruction}
                  </div>
                )}
              </div>
            )
          )}

          {check && <HomeSafeCard check={check} now={now} clock={clock} {...safeActions} />}

          {stayed && !arrived && (
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-[#E5484D]/10 px-4 py-3 text-[13px] text-ink">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E5484D]" aria-hidden="true" />
              Staying on your way through the jam near {stayed.near}. It adds about {stayed.cost} min, already in your arrival time.
            </p>
          )}

          <SafetyBar
            check={check}
            onSetUp={() => setSafeSetup(true)}
            share={{ from: plan.from.name, to: plan.to.name, arrive: clock(depart + track.totalMinutes), near: arrived ? undefined : lastNear }}
          />
          <HomeSafeDialog
            open={safeSetup}
            onClose={() => setSafeSetup(false)}
            arriveAt={depart + track.totalMinutes}
            clock={clock}
            onStart={(c) => {
              setSafe({ ...c, status: 'watching' });
              toast(`Home-safe check on. Tap “I’m home” by ${clock(c.homeBy)}.`);
            }}
          />

          <h2 className="mt-6 text-[15px] font-semibold">Your route</h2>
          <ol className="mt-2 space-y-1">
            {track.legs.map((l, i) => (
              <li key={`${i}-${l.instruction}`} className={`flex items-center gap-3 rounded-xl px-2 py-2 ${i === legIndex && !arrived ? 'bg-ink/5' : ''}`}>
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${i < legIndex || arrived ? 'bg-go text-white' : 'ring-1 ring-line'}`}>
                  {i < legIndex || arrived ? <Check className="h-3.5 w-3.5" aria-label="Done" /> : <span className="num text-[11px] text-muted">{i + 1}</span>}
                </span>
                <span className={`min-w-0 flex-1 text-[14px] ${i < legIndex || arrived ? 'text-muted line-through' : ''}`}>{l.instruction}</span>
                <span className="num shrink-0 text-[13px] text-muted">{duration(Math.max(1, Math.round(l.minutes)))}</span>
              </li>
            ))}
          </ol>

          <p className="mt-5 text-[12px] leading-relaxed text-muted">
            Demo drive: the trip plays back at {speed}× speed from {plan.departAt}, with simulated traffic. A jam appears on the road ahead to show how Hop reroutes you. On a real trip, Hop would follow your phone’s location. With the home-safe check on, the clock keeps running after you arrive so you can see what happens if you don’t tap “I’m home”.
          </p>
          <button type="button" onClick={() => navigate(back)} className="mt-2 -ml-3 inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[14px] text-muted hover:text-ink">
            <Route className="h-4 w-4" /> End trip
          </button>
        </>
      )}
    </MapLayout>
  );
}

function LegIcon({ leg }: { leg: Leg }) {
  const meta = MODE_META[leg.mode];
  return (
    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10">
      <meta.icon className="h-[18px] w-[18px]" style={{ color: meta.color }} aria-hidden="true" />
    </span>
  );
}

/** A ride or drive that stays the same way of travelling, just on another road. */
const sameRide = (jam: Jam) => !!jam.reroute && jam.reroute.best.mode === jam.mode && (jam.mode === 'ride' || jam.mode === 'rental');
/** Only suggest a change that saves real time, and never "the bus you're already on". */
/** For the same car on a new road: the planner's ride notes are about pickup, which no longer applies. */
const roadNote = (r: RerouteResponse) => (r.best.legs[0]?.detail?.startsWith('Goes round') ? r.best.legs[0].detail : 'Another road, clear of the jam');
const worthIt = (jam: Jam) => !!jam.reroute && jam.saved >= 5 && (jam.reroute.best.mode !== jam.mode || sameRide(jam));

function JamCard({ jam, depart, track }: { jam: Jam; depart: number; track: ReturnType<typeof buildTrack> }) {
  const reduce = useReducedMotion();
  const r = jam.reroute;
  const stopAt = minutesAt(track, jam.stopKm);
  return (
    <motion.div
      layout
      initial={reduce ? false : { opacity: 0, y: -10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduce ? undefined : { opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: EASE }}
      className="mb-3 rounded-[22px] bg-surface p-5 ring-2 ring-[#E5484D]/60"
      role="alert"
    >
      <div className="flex items-center gap-2 text-[13px] font-semibold text-[#C4373C]">
        <TriangleAlert className="h-4 w-4" aria-hidden="true" /> Jam ahead near {jam.near}
      </div>
      {jam.status === 'checking' && <p className="mt-2 text-[15px]">Finding a way round it…</p>}
      {jam.status === 'error' && <p className="mt-2 text-[15px]">Hop couldn’t check other routes just now. Stay on your way; it adds about {jam.cost} min.</p>}
      {jam.status === 'none' && <p className="mt-2 text-[15px]">There’s no stop before it where you could change. It adds about {jam.cost} min.</p>}
      {jam.status === 'ask' && r && jam.stop && (
        worthIt(jam) ? (
          <>
            <p className="mt-2 text-[15px] leading-snug">
              Staying on your way costs about {jam.cost} min. {sameRide(jam) ? 'Hop found a clearer road' : 'Hop found a faster way'} from <span className="font-semibold">{jam.stop.name}</span>:
            </p>
            <div className="mt-3 rounded-2xl bg-ink/5 p-4">
              <div className="font-serif text-[20px] leading-tight">{sameRide(jam) ? `Same ${jam.mode === 'ride' ? 'ride' : 'car'}, a different road` : r.best.title}</div>
              {sameRide(jam) && <div className="mt-0.5 text-[13px] text-muted">{roadNote(r)}</div>}
              <div className="num mt-1.5 flex flex-wrap gap-x-4 text-[14px]">
                <span>Arrive {clock(depart + stopAt + jam.bestMinutes)}</span>
                <span className="font-semibold text-go">{jam.saved} min sooner</span>
              </div>
            </div>
          </>
        ) : (
          <p className="mt-2 text-[15px] leading-snug">
            {jam.cost <= 3 ? 'Your way goes past it without much delay.' : `Your way is still the best. The jam adds about ${jam.cost} min.`}
          </p>
        )
      )}
    </motion.div>
  );
}

function JamActions({ jam, onTake, onStay }: { jam: Jam; onTake: () => void; onStay: () => void }) {
  if (jam.status === 'ask' && worthIt(jam)) {
    return (
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button type="button" onClick={onTake} className="hop-press inline-flex h-13 items-center justify-center rounded-full bg-signal text-[15px] font-semibold text-[#0E0F0C]">
          Take the new route
        </button>
        <button type="button" onClick={onStay} className="inline-flex h-13 items-center justify-center rounded-full px-5 text-[14px] font-medium ring-1 ring-line hover:ring-ink/40">
          Stay
        </button>
      </div>
    );
  }
  return (
    <button type="button" onClick={onStay} className="inline-flex h-13 w-full items-center justify-center rounded-full bg-ink text-[15px] font-semibold text-paper">
      {jam.status === 'ask' ? 'Keep going' : 'OK'}
    </button>
  );
}

function ArrivedCard({ name, minutes, saved, rerouted }: { name: string; minutes: number; saved: number; rerouted: boolean }) {
  return (
    <div className="rounded-[22px] bg-night p-5 text-[#EDEBE6]">
      <div className="flex items-center gap-2 text-[13px] text-[#6EE0AE]">
        <Check className="h-4 w-4" aria-hidden="true" /> You’ve arrived
      </div>
      <div className="mt-1 font-serif text-[26px] leading-tight">{name}</div>
      <p className="mt-2 text-[14px] text-[#EDEBE6]/75">
        {duration(minutes)} door to door.
        {rerouted && saved > 0 ? ` Hop’s reroute saved you about ${saved} min.` : ''} Saved to your trips.
      </p>
    </div>
  );
}
