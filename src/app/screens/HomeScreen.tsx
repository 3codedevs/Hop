import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, ArrowUpDown, ChevronDown, ChevronRight, LocateFixed, PlaneLanding, Route, UserRound } from 'lucide-react';
import type { ArriveResponse, Prefer } from '../../../shared/types';
import { Link } from '../../components/Link';
import { navigate } from '../../lib/router';
import { brtParam, usePlaces } from '../api';
import { CorridorCard } from '../Corridors';
import { lagosNow } from '../format';
import { HopMap, type MapPoint } from '../HopMap';
import { MapLayout } from '../MapLayout';
import { DEMO_TRIP, POPULAR_TRIPS, PREFS, airportPath, dayPath, isPrefer, planPath } from '../paths';
import { PlacePicker } from '../PlacePicker';
import { locateNearest, locatedMessage } from '../location';
import { locationOkStore, toast, useCowry, useRecent } from '../store';
import { useNetwork } from '../traffic';
import { LocationAskDialog } from '../features/Privacy';
import { SavedPlaceChips } from '../features/SavedPlaces';
import { useStrings } from '../i18n';
import { useIdentity } from '../identity';

const TIMES = [
  { value: '07:30', label: '07:30, morning rush' },
  { value: '08:00', label: '08:00, morning rush' },
  { value: '13:00', label: '13:00, midday' },
  { value: '18:00', label: '18:00, evening rush' },
];

function greeting(t: string, s: ReturnType<typeof useStrings>) {
  const h = Number(t.slice(0, 2));
  return h < 12 ? s.morning : h < 17 ? s.afternoon : s.evening;
}

export function HomeScreen({ params }: { params: URLSearchParams }) {
  const { data: places = [], error } = usePlaces();
  const recent = useRecent();
  const s = useStrings();
  const me = useIdentity();
  const [now] = useState(() => lagosNow());
  const { data: net } = useNetwork(now);
  const [from, setFrom] = useState(params.get('from') ?? '');
  const [to, setTo] = useState(params.get('to') ?? '');
  const [time, setTime] = useState(params.get('t') ?? 'now');
  const [prefer, setPrefer] = useState<Prefer>(() => {
    const p = params.get('prefer');
    return isPrefer(p) ? p : 'best';
  });
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const [mode, setMode] = useState<'leave' | 'arrive'>(params.get('by') ? 'arrive' : 'leave');
  const [by, setBy] = useState(params.get('by') ?? '09:00');
  const [working, setWorking] = useState(false);
  const cowry = useCowry();
  const [locating, setLocating] = useState(false);

  const [askLocation, setAskLocation] = useState(false);

  const locateMe = async () => {
    setPicking(null);
    // Explain first; the browser's own prompt only comes after a yes
    if (!locationOkStore.get()) return setAskLocation(true);
    setAskLocation(false);
    setLocating(true);
    const r = await locateNearest(places);
    setLocating(false);
    if ('error' in r) return toast(r.error);
    setFrom(r.place.id);
    toast(locatedMessage(r));
  };

  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const fromPlace = byId.get(from);
  const toPlace = byId.get(to);
  const points = useMemo(() => {
    const pts: MapPoint[] = [];
    if (fromPlace) pts.push({ lngLat: fromPlace.lngLat, kind: 'from' });
    if (toPlace) pts.push({ lngLat: toPlace.lngLat, kind: 'to' });
    return pts;
  }, [fromPlace, toPlace]);

  // One-tap trips: the ones you took last, then the popular ones, only for stops Hop knows
  const quick = useMemo(() => {
    const seenPairs = new Set<string>();
    return [...recent, ...POPULAR_TRIPS]
      .filter((q) => byId.has(q.from) && byId.has(q.to))
      .filter((q) => {
        const k = `${q.from}-${q.to}`;
        if (seenPairs.has(k)) return false;
        seenPairs.add(k);
        return true;
      })
      .slice(0, 4);
  }, [recent, byId]);

  const same = !!from && from === to;
  const canGo = !!fromPlace && !!toPlace && !same;
  const presetTime = time === 'now' || TIMES.some((t) => t.value === time);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!canGo) return;
    if (mode === 'leave') return navigate(planPath({ from, to, t: time === 'now' ? lagosNow() : time, prefer }));
    // Arrive by: ask Hop for the latest leave time that still makes it
    setWorking(true);
    try {
      const res = await fetch(`/api/arrive?${new URLSearchParams({ from, to, by, prefer })}${brtParam(cowry)}`);
      const body = (await res.json()) as ArriveResponse & { error?: string };
      if (!res.ok) return toast(body.error ?? 'Something went wrong. Please try again.');
      navigate(planPath({ from, to, t: body.leaveAt, prefer, by }));
    } catch {
      toast('Couldn’t reach Hop. Check your connection.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <>
      <MapLayout
        initialSnap="half"
        halfRatio={0.68}
        map={(padding) => <HopMap points={points} time={time === 'now' ? undefined : time} padding={padding} view="clean" connect />}
        header={
          <div>
            <p className="text-[13px] text-muted">{greeting(now, s)}, {me.name}</p>
            <h1 className="font-serif text-[30px] leading-[1.05] font-normal tracking-[-0.015em]">{s.whereTo}</h1>
          </div>
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={!canGo || working}
              className="group inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-signal text-[16px] font-semibold text-[#0E0F0C] transition-colors disabled:bg-ink/10 disabled:text-muted"
            >
              {working ? 'Working out when to leave…' : !fromPlace ? s.chooseStart : !toPlace ? s.chooseDest : mode === 'arrive' ? 'When should I leave?' : s.findBest}
              {canGo && <ArrowRight className="h-4 w-4" />}
            </button>
            {same && <p className="mt-2 text-center text-[13px] text-signal-deep">Pick two different places.</p>}
          </>
        }
      >
        <form onSubmit={(e) => void submit(e)}>
          <div className="relative rounded-[20px] bg-surface ring-1 ring-line">
            <Field kind="from" label={s.from} value={fromPlace?.name} placeholder={s.chooseStart} onClick={() => setPicking('from')} />
            <div className="mx-5 h-px bg-line" />
            <Field kind="to" label={s.to} value={toPlace?.name} placeholder={s.chooseDest} onClick={() => setPicking('to')} />
            <button
              type="button"
              onClick={() => {
                setFrom(to);
                setTo(from);
              }}
              aria-label="Swap start and destination"
              className="absolute top-1/2 right-3 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-paper ring-1 ring-line hover:ring-ink/40"
            >
              <ArrowUpDown className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            <button
              type="button"
              onClick={() => void locateMe()}
              disabled={locating}
              className="hop-press inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[14px] font-medium disabled:opacity-60"
            >
              <LocateFixed className={`h-4 w-4 ${locating ? 'animate-pulse text-signal-deep' : ''}`} aria-hidden="true" />
              {locating ? 'Finding you…' : s.useLocation}
            </button>
            <SavedPlaceChips places={places} onGo={(id) => setTo(id)} />
          </div>
          {quick.length > 0 && (
            <div className="mt-1 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="One-tap trips">
              {quick.map((q) => (
                <button
                  key={`${q.from}-${q.to}`}
                  type="button"
                  onClick={() => {
                    setFrom(q.from);
                    setTo(q.to);
                    setMode('leave');
                    setTime(q.t);
                  }}
                  className="hop-press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-ink/5 px-4 text-[14px] hover:bg-ink/8"
                >
                  <span>{byId.get(q.from)?.name}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  <span>{byId.get(q.to)?.name}</span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-ink/5 p-1" role="group" aria-label="Leave at or arrive by">
            {(['leave', 'arrive'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-10 rounded-full text-[14px] transition-colors ${mode === m ? 'bg-surface font-medium shadow-sm' : 'text-muted hover:text-ink'}`}
              >
                {m === 'leave' ? s.leaveAt : s.arriveBy}
              </button>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {mode === 'leave' ? (
              <Select label="Leave" value={presetTime ? time : 'custom'} onChange={(v) => setTime(v === 'custom' ? '09:00' : v)}>
                <option value="now">Now, {now}</option>
                {TIMES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
                <option value="custom">Pick a time…</option>
              </Select>
            ) : (
              <label className="flex min-h-14 flex-col justify-center rounded-2xl bg-surface px-4 py-2 ring-1 ring-line focus-within:ring-2 focus-within:ring-ink">
                <span className="text-[13px] text-muted">{s.arriveBy}</span>
                <input type="time" value={by} onChange={(e) => e.target.value && setBy(e.target.value)} className="num bg-transparent text-[15px] font-medium outline-none" />
              </label>
            )}
            <Select label="Show me" value={prefer} onChange={(v) => setPrefer(v as Prefer)}>
              {PREFS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </Select>
          </div>
          {mode === 'leave' && !presetTime && (
            <label className="mt-2 flex min-h-12 items-center justify-between rounded-2xl bg-surface px-4 ring-1 ring-line">
              <span className="text-[14px] text-muted">Leave at</span>
              <input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} className="num bg-transparent text-[16px] outline-none" />
            </label>
          )}
          {error && <p className="mt-2 text-[14px] text-signal-deep">{error}</p>}
        </form>

        <div className="mt-6 grid grid-cols-2 gap-2">
          <Link to={dayPath()} className="hop-press flex flex-col gap-2 rounded-[18px] bg-surface p-4 ring-1 ring-line hover:ring-ink/40">
            <Route className="h-5 w-5 text-signal-deep" aria-hidden="true" />
            <span className="text-[15px] leading-tight font-medium">{s.planDay}</span>
            <span className="text-[13.5px] leading-snug text-muted">Several stops: ride or rent a car?</span>
          </Link>
          <Link to={airportPath()} className="hop-press flex flex-col gap-2 rounded-[18px] bg-surface p-4 ring-1 ring-line hover:ring-ink/40">
            <PlaneLanding className="h-5 w-5 text-signal-deep" aria-hidden="true" />
            <span className="text-[15px] leading-tight font-medium">{s.flying}</span>
            <span className="text-[13.5px] leading-snug text-muted">From the airport, the smart way on</span>
          </Link>
          <Link to="/app/driver" className="hop-press col-span-2 flex items-center gap-3 rounded-[18px] bg-surface p-4 ring-1 ring-line hover:ring-ink/40">
            <UserRound className="h-5 w-5 shrink-0 text-signal-deep" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] leading-tight font-medium">Driver days</span>
              <span className="block text-[13.5px] leading-snug text-muted">A driver on Mon and Tue, Hop on the other days</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          </Link>
        </div>

        <Link to={planPath({ ...DEMO_TRIP, prefer: 'best' })} className="group mt-3 block rounded-[20px] bg-night p-5 text-[#EDEBE6]">
          <span className="text-[13px] text-[#EDEBE6]/60">Try the demo trip</span>
          <span className="mt-1 block font-serif text-[24px] leading-tight">Yaba to Lekki Phase 1</span>
          <span className="mt-1 flex items-center justify-between gap-4 text-[14px] text-[#EDEBE6]/70">
            <span>08:00, the morning rush. See which way wins.</span>
            <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>

        {!net && (
          <section className="mt-7" aria-busy="true" aria-label="Loading Lagos traffic">
            <div className="h-5 w-32 animate-pulse rounded bg-ink/8" />
            <div className="mt-3 flex gap-3 overflow-hidden">
              {[0, 1].map((i) => (
                <div key={i} className="h-28 w-[17.5rem] shrink-0 animate-pulse rounded-[20px] bg-ink/6" />
              ))}
            </div>
          </section>
        )}
        {net && (
          <section className="mt-7">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[15px] font-semibold">{s.lagosNow}</h2>
              <Link to="/app/map" className="inline-flex min-h-11 items-center text-[13px] text-muted hover:text-ink">Live map</Link>
            </div>
            <div className="-mx-5 mt-1 flex snap-x gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:-mx-6 lg:px-6">
              {net.corridors.map((c) => (
                <CorridorCard key={c.id} corridor={c} time={now} className="w-[17.5rem] shrink-0 snap-start" />
              ))}
            </div>
            <p className="text-[13px] text-muted">Traffic is simulated for the demo.</p>
          </section>
        )}

        {recent.length > 0 && (
          <TripList title={s.recent} action={{ to: '/app/trips', label: 'See all' }} trips={recent.slice(0, 3)} name={(id) => byId.get(id)?.name} />
        )}
        <TripList title={s.popular} trips={[...POPULAR_TRIPS]} name={(id) => byId.get(id)?.name} />
      </MapLayout>

      <PlacePicker
        open={picking !== null}
        title={picking === 'to' ? 'Where are you going?' : 'Where are you starting?'}
        places={places}
        value={picking === 'to' ? to : from}
        onPick={(id) => {
          if (picking === 'to') setTo(id);
          else setFrom(id);
          setPicking(null);
        }}
        onClose={() => setPicking(null)}
        onLocate={picking === 'from' ? () => void locateMe() : undefined}
      />
      <LocationAskDialog open={askLocation} onAllow={() => void locateMe()} onClose={() => setAskLocation(false)} />
    </>
  );
}

function TripList({ title, trips, name, action }: { title: string; trips: { from: string; to: string; t: string }[]; name: (id: string) => string | undefined; action?: { to: string; label: string } }) {
  return (
    <section className="mt-7">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {action && <Link to={action.to} className="inline-flex min-h-11 items-center text-[13px] text-muted hover:text-ink">{action.label}</Link>}
      </div>
      <ul className="mt-1 divide-y divide-line overflow-hidden rounded-[18px] bg-surface ring-1 ring-line">
        {trips.map((trip) => (
          <li key={`${trip.from}-${trip.to}`}>
            <Link to={planPath({ ...trip, prefer: 'best' })} className="flex min-h-14 items-center justify-between gap-4 px-4 py-2 hover:bg-ink/3">
              <span className="text-[15px]">
                {name(trip.from) ?? '…'} <span className="text-muted">to</span> {name(trip.to) ?? '…'}
              </span>
              <span className="flex items-center gap-2 text-[14px] text-muted">
                <span className="num">{trip.t}</span>
                <ChevronRight className="h-4 w-4" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <label className="relative flex min-h-14 flex-col justify-center rounded-2xl bg-surface px-4 py-2 ring-1 ring-line focus-within:ring-2 focus-within:ring-ink">
      <span className="text-[13px] text-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full appearance-none truncate bg-transparent pr-6 text-[15px] font-medium outline-none">
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 bottom-3 h-4 w-4 text-muted" aria-hidden="true" />
    </label>
  );
}

function Field({ kind, label, value, placeholder, onClick }: { kind: 'from' | 'to'; label: string; value?: string; placeholder: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-16 w-full items-center gap-4 px-5 pr-18 text-left">
      <span aria-hidden="true" className={kind === 'from' ? 'h-3 w-3 shrink-0 rounded-full border-[3px] border-ink' : 'h-3 w-3 shrink-0 rounded-full bg-signal'} />
      <span className="min-w-0">
        <span className="block text-[13px] text-muted">{label}</span>
        <span className={`block truncate text-[17px] ${value ? 'font-medium' : 'text-muted'}`}>{value ?? placeholder}</span>
      </span>
    </button>
  );
}
