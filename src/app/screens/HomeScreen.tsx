import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowUpDown, ChevronRight, Clock, LocateFixed, PlaneLanding, Route, UserRound, type LucideIcon } from 'lucide-react';
import type { ArriveResponse, Prefer } from '../../../shared/types';
import { Link } from '../../components/Link';
import { navigate } from '../../lib/router';
import { brtParam, usePlaces } from '../api';
import { CorridorRows } from '../Corridors';
import { Choice, Dialog, Group, PrimaryButton, inputClass } from '../Dialog';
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

const TIMES = ['07:30', '13:00', '18:00'];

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
  const [timing, setTiming] = useState(false);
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

  // The trips you took last, then the demo trip and the popular ones, only for stops Hop knows
  const quick = useMemo(() => {
    const seenPairs = new Set<string>();
    return [...recent, DEMO_TRIP, ...POPULAR_TRIPS]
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
  const when = mode === 'arrive' ? by : time === 'now' ? `Now, ${now}` : time;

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
        halfRatio={0.66}
        map={(padding) => <HopMap points={points} time={time === 'now' ? undefined : time} padding={padding} view="clean" connect />}
        header={
          <div>
            <p className="text-[14px] text-muted">{greeting(now, s)}, {me.name}</p>
            <h1 className="mt-1 font-serif text-[34px] leading-[1.05] font-normal tracking-[-0.02em]">{s.whereTo}</h1>
          </div>
        }
        footer={
          canGo ? (
            <button
              type="button"
              onClick={() => void submit()}
              disabled={working}
              className="hop-press inline-flex h-13 w-full items-center justify-center rounded-full bg-signal text-[16px] font-semibold text-[#0E0F0C] disabled:bg-ink/10 disabled:text-muted"
            >
              {working ? 'Working out when to leave…' : mode === 'arrive' ? 'When should I leave?' : s.findBest}
            </button>
          ) : undefined
        }
      >
        <form onSubmit={(e) => void submit(e)}>
          <div className="overflow-hidden rounded-[24px] bg-surface">
            <div className="relative">
              <Field kind="from" label={s.from} value={fromPlace?.name} placeholder={s.chooseStart} onClick={() => setPicking('from')} />
              <div className="ml-13 h-px bg-line" />
              <Field kind="to" label={s.to} value={toPlace?.name} placeholder={s.chooseDest} onClick={() => setPicking('to')} />
              {from ? (
                <button
                  type="button"
                  onClick={() => {
                    setFrom(to);
                    setTo(from);
                  }}
                  aria-label="Swap start and destination"
                  className="absolute top-1/2 right-3 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-ink"
                >
                  <ArrowUpDown className="h-[18px] w-[18px]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void locateMe()}
                  disabled={locating}
                  aria-label={locating ? 'Finding you…' : s.useLocation}
                  className="absolute top-2.5 right-3 grid h-11 w-11 place-items-center rounded-full text-signal-deep hover:bg-ink/5"
                >
                  <LocateFixed className={`h-5 w-5 ${locating ? 'animate-pulse' : ''}`} />
                </button>
              )}
            </div>
            <div className="ml-13 h-px bg-line" />
            <button type="button" onClick={() => setTiming(true)} className="flex min-h-14 w-full items-center gap-3.5 px-5 py-2 text-left hover:bg-ink/3">
              <Clock className="-mx-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <span className="shrink-0 text-[15px]">{mode === 'leave' ? s.leaveAt : s.arriveBy}</span>
              <span className="num min-w-0 flex-1 truncate text-right text-[15px] text-muted">
                {when}
                {prefer !== 'best' && ` · ${PREFS.find((p) => p.id === prefer)?.label}`}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink/30" aria-hidden="true" />
            </button>
          </div>
          {same && <p className="mt-3 px-1 text-[14px] text-signal-deep">Pick two different places.</p>}
          {error && <p className="mt-3 px-1 text-[14px] text-signal-deep">{error}</p>}

          <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] lg:-mx-6 lg:px-6">
            <SavedPlaceChips places={places} onGo={(id) => setTo(id)} />
          </div>
        </form>

        <TripList title={recent.length > 0 ? s.recent : s.popular} action={recent.length > 0 ? { to: '/app/trips', label: 'See all' } : undefined} trips={quick} name={(id) => byId.get(id)?.name} />

        <Section title={s.lagosNow} action={{ to: '/app/map', label: 'Live map' }}>
          {net ? (
            <CorridorRows corridors={net.corridors.slice(0, 3)} time={now} />
          ) : (
            <div className="h-48 animate-pulse rounded-[24px] bg-ink/6" aria-busy="true" aria-label="Loading Lagos traffic" />
          )}
          <p className="mt-2 px-1 text-[13px] text-muted">Traffic is simulated for the demo.</p>
        </Section>

        <Section title="More ways to plan">
          <ul className="divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
            <More to={dayPath()} icon={Route} title={s.planDay} text="Several stops, one plan" />
            <More to={airportPath()} icon={PlaneLanding} title={s.flying} text="The smart way out of the airport" />
            <More to="/app/driver" icon={UserRound} title="Driver days" text="A driver on the days you choose" />
          </ul>
        </Section>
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
      <Dialog open={timing} title="When are you going?" onClose={() => setTiming(false)} footer={<PrimaryButton onClick={() => setTiming(false)}>Done</PrimaryButton>}>
        <div className="grid grid-cols-2 gap-1 rounded-full bg-ink/5 p-1" role="group" aria-label="Leave at or arrive by">
          {(['leave', 'arrive'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`min-h-11 rounded-full text-[15px] transition-colors ${mode === m ? 'bg-surface font-medium shadow-sm' : 'text-muted hover:text-ink'}`}
            >
              {m === 'leave' ? s.leaveAt : s.arriveBy}
            </button>
          ))}
        </div>
        {mode === 'leave' ? (
          <Group label="Time">
            <Choice selected={time === 'now'} onClick={() => setTime('now')}>Now</Choice>
            {TIMES.map((t) => (
              <Choice key={t} selected={time === t} onClick={() => setTime(t)}><span className="num">{t}</span></Choice>
            ))}
            <input type="time" aria-label="Pick another time" value={time === 'now' ? now : time} onChange={(e) => e.target.value && setTime(e.target.value)} className={`${inputClass} num mt-1`} />
          </Group>
        ) : (
          <Group label="Be there by">
            <input type="time" aria-label={s.arriveBy} value={by} onChange={(e) => e.target.value && setBy(e.target.value)} className={`${inputClass} num`} />
          </Group>
        )}
        <Group label="Show me first">
          {PREFS.map((p) => (
            <Choice key={p.id} selected={prefer === p.id} onClick={() => setPrefer(p.id)}>{p.label}</Choice>
          ))}
        </Group>
      </Dialog>
      <LocationAskDialog open={askLocation} onAllow={() => void locateMe()} onClose={() => setAskLocation(false)} />
    </>
  );
}

function Section({ title, action, children }: { title: string; action?: { to: string; label: string }; children: ReactNode }) {
  return (
    <section className="mt-9">
      <div className="flex min-h-11 items-center justify-between px-1">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{title}</h2>
        {action && <Link to={action.to} className="inline-flex min-h-11 items-center text-[14px] font-medium text-signal-deep">{action.label}</Link>}
      </div>
      <div className="mt-1">{children}</div>
    </section>
  );
}

function TripList({ title, trips, name, action }: { title: string; trips: { from: string; to: string; t: string }[]; name: (id: string) => string | undefined; action?: { to: string; label: string } }) {
  return (
    <Section title={title} action={action}>
      <ul className="divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
        {trips.map((trip) => (
          <li key={`${trip.from}-${trip.to}`}>
            <Link to={planPath({ ...trip, prefer: 'best' })} className="flex min-h-15 items-center justify-between gap-4 px-5 py-2 hover:bg-ink/3">
              <span className="text-[16px]">
                {name(trip.from) ?? '…'} <span className="text-muted">to</span> {name(trip.to) ?? '…'}
              </span>
              <span className="num text-[14px] text-muted">{trip.t}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function More({ to, icon: Icon, title, text }: { to: string; icon: LucideIcon; title: string; text: string }) {
  return (
    <li>
      <Link to={to} className="flex min-h-18 items-center gap-4 px-5 py-3 hover:bg-ink/3">
        <Icon className="h-5 w-5 shrink-0 text-signal-deep" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-[16px]">{title}</span>
          <span className="block text-[14px] text-muted">{text}</span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-ink/30" aria-hidden="true" />
      </Link>
    </li>
  );
}

function Field({ kind, label, value, placeholder, onClick }: { kind: 'from' | 'to'; label: string; value?: string; placeholder: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-16 w-full items-center gap-4 pr-16 pl-5 text-left">
      <span aria-hidden="true" className={kind === 'from' ? 'h-3 w-3 shrink-0 rounded-full border-[3px] border-ink' : 'h-3 w-3 shrink-0 rounded-full bg-signal'} />
      <span className="min-w-0">
        {value && <span className="block text-[13px] text-muted">{label}</span>}
        <span className={`block truncate text-[17px] ${value ? 'font-medium' : 'text-muted'}`}>{value ?? placeholder}</span>
      </span>
    </button>
  );
}
