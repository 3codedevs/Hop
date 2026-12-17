import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Bookmark, BookmarkCheck, ChevronDown, ChevronLeft, ChevronRight, Clock, CreditCard, Flag, Share2 } from 'lucide-react';
import type { Leg, Money, PlanResponse, TrafficLevel, TripOption } from '../../../shared/types';
import { Link } from '../../components/Link';
import { navigate } from '../../lib/router';
import { EASE, MODE_META } from '../../lib/ui';
import { usePlan, type TripQuery } from '../api';
import { duration, lagosNow, money, naira } from '../format';
import { HopMap, type MapPoint } from '../HopMap';
import { MapLayout } from '../MapLayout';
import { PREFS, homePath, isPrefer, planPath, tripPath } from '../paths';
import { LeaveTimeDialog } from '../features/LeaveTimeDialog';
import { ReportDialog } from '../features/ReportDialog';
import { cowryStore, isRouteSaved, rememberTrip, toast, toggleRoute, useCowry, useSavedRoutes } from '../store';

const TRAFFIC_DOT: Record<TrafficLevel, string> = {
  clear: 'bg-[#2E9D68]',
  moderate: 'bg-[#E9A23B]',
  heavy: 'bg-[#E5484D]',
  gridlock: 'bg-[#8E1B1B]',
};
const TAG_LABEL = { best: 'Hop’s pick', cheapest: 'Cheapest', fastest: 'Fastest' } as const;
const mid = (m: Money) => (m.min + m.max) / 2;

/** What this option saves over a ride-hail, rounded, when it's worth mentioning. */
function savingVsRide(o: TripOption, plan: PlanResponse) {
  const ride = plan.options.find((x) => x.mode === 'ride');
  if (!ride || o.mode === 'ride' || o.mode === 'rental') return 0;
  const s = Math.round((mid(ride.cost) - mid(o.cost)) / 100) * 100;
  return s >= 500 ? s : 0;
}

export function PlanScreen({ params }: { params: URLSearchParams }) {
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const t = params.get('t');
  const p = params.get('prefer');
  const prefer = isPrefer(p) ? p : 'best';
  const optId = params.get('opt');
  const by = params.get('by');

  // Pin the leave time in the URL so the page can be shared and reloaded
  useEffect(() => {
    if (!t) navigate(planPath({ from, to, t: lagosNow(), prefer }), { replace: true });
  }, [t, from, to, prefer]);

  const query = useMemo<TripQuery | null>(() => (t ? { from, to, t, prefer } : null), [from, to, t, prefer]);
  const { data, error, loading } = usePlan(query);

  useEffect(() => {
    if (data && t) rememberTrip({ from, to, t });
  }, [data, from, to, t]);

  const selected = data?.options.find((o) => o.id === optId) ?? null;
  const shown = selected ?? data?.options[0];
  const points = useMemo<MapPoint[]>(() => (data ? [{ lngLat: data.from.lngLat, kind: 'from' }, { lngLat: data.to.lngLat, kind: 'to' }] : []), [data]);
  const listPath = planPath({ from, to, t: t ?? undefined, prefer });

  return (
    <MapLayout
      initialSnap="half"
      resetKey={optId ?? 'list'}
      map={(padding) => <HopMap legs={shown?.legs} points={points} time={t ?? undefined} padding={padding} view="clean" />}
      header={
        <div className="flex items-start gap-2">
          <Link
            to={selected ? listPath : homePath({ from, to, t: t ?? undefined, prefer })}
            aria-label={selected ? 'All options' : 'Change trip'}
            className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          {data ? (
            <div className="min-w-0 pt-1">
              <h1 className="truncate font-serif text-[24px] leading-tight font-normal">
                {data.from.name} <span className="text-muted italic">to</span> {data.to.name}
              </h1>
              <div className="num mt-1 flex flex-wrap items-center gap-x-2 text-[14px] text-muted">
                <span>Leave {data.departAt}</span>
                <span aria-hidden="true">·</span>
                <span>{data.distanceKm} km</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${TRAFFIC_DOT[data.traffic.level]}`} aria-hidden="true" />
                  {data.traffic.label}
                  {data.traffic.source !== 'simulated' && <span className="sr-only">, live</span>}
                </span>
              </div>
            </div>
          ) : (
            <div className="h-14 flex-1 animate-pulse rounded-xl bg-ink/6" />
          )}
        </div>
      }
      footer={selected && data ? <TripActions plan={data} query={{ from, to, t: t ?? '', prefer }} opt={selected.id} /> : undefined}
    >
      {error && <ErrorState message={error} />}
      {loading && <Skeleton />}
      {data && by && !selected && (
        <p className="mb-4 flex items-start gap-3 px-1 text-[15px] leading-relaxed">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-go" aria-hidden="true" />
          <span>
            To be there by <span className="num font-semibold">{by}</span>, leave by <span className="num font-semibold">{data.departAt}</span>. You arrive about{' '}
            <span className="num">{data.options[0].arriveAt}</span>, with a few minutes to spare.
          </span>
        </p>
      )}
      {data && (selected ? <TripDetails plan={data} option={selected} /> : <Options plan={data} query={{ from, to, t: t!, prefer }} />)}
    </MapLayout>
  );
}

function Options({ plan, query }: { plan: PlanResponse; query: TripQuery }) {
  const reduce = useReducedMotion();
  const cowry = useCowry();
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [pick, ...rest] = plan.options;
  return (
    <div>
      <Link to={planPath({ ...query, opt: pick.id })} className="block rounded-[28px] bg-surface p-6 hover:bg-surface/80" aria-live="polite">
        <span className="text-[14px] font-medium text-signal-deep">{query.prefer === 'best' ? 'Hop’s pick' : `${PREFS.find((x) => x.id === query.prefer)?.label} way`}</span>
        <span className="mt-1 flex items-center justify-between gap-3 font-serif text-[28px] leading-tight tracking-[-0.01em]">
          {plan.headline}
          <ChevronRight className="h-5 w-5 shrink-0 text-ink/30" aria-hidden="true" />
        </span>
        <span className="mt-5 grid grid-cols-[auto_auto_auto] justify-between gap-3">
          <Figure label="Time" value={duration(pick.minutes)} />
          <Figure label="Cost" value={money(pick.cost)} />
          <Figure label="Arrive" value={pick.arriveAt} />
        </span>
        <span className="mt-5 block text-[15px] leading-relaxed text-muted">{plan.reason}</span>
      </Link>

      <div className="mt-8 flex min-h-11 items-center justify-between gap-3 px-1">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em]">Other ways</h2>
        <label className="relative inline-flex min-h-11 items-center text-[14px] font-medium text-signal-deep">
          <span className="sr-only">Rank options by</span>
          <select
            value={query.prefer}
            onChange={(e) => navigate(planPath({ ...query, prefer: e.target.value as TripQuery['prefer'] }), { replace: true })}
            className="h-11 appearance-none bg-transparent pr-5 text-right outline-none focus-visible:underline"
          >
            {PREFS.map((p) => (
              <option key={p.id} value={p.id} className="text-[#0E0F0C]">{p.label}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-0 h-4 w-4" aria-hidden="true" />
        </label>
      </div>
      <ol className="mt-1 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
        {rest.map((o, i) => (
          <motion.li key={o.id} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: i * 0.04 }}>
            <OptionRow option={o} to={planPath({ ...query, opt: o.id })} saving={savingVsRide(o, plan)} />
          </motion.li>
        ))}
      </ol>

      <div className="mt-8 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
        <button type="button" onClick={() => setLeaveOpen(true)} className="flex min-h-15 w-full items-center gap-4 px-5 text-left text-[16px] hover:bg-ink/3">
          <Clock className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          <span className="flex-1">Would leaving earlier help?</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink/30" aria-hidden="true" />
        </button>
        <label className="flex min-h-15 cursor-pointer items-center gap-4 px-5 py-3">
          <CreditCard className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          <span className="flex-1">
            <span className="block text-[16px]">I have a Cowry card</span>
            {!cowry && <span className="block text-[14px] text-muted">BRT is left out. It doesn’t take cash.</span>}
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={cowry}
            onChange={(e) => {
              cowryStore.set(e.target.checked);
              toast(e.target.checked ? 'BRT is back in your options.' : 'No Cowry card: BRT left out.');
            }}
            className="hop-switch"
          />
        </label>
      </div>
      <LeaveTimeDialog open={leaveOpen} onClose={() => setLeaveOpen(false)} trip={query} />

      <p className="mt-6 px-1 text-[13px] leading-relaxed text-muted">
        Fares are estimates. Lagos has no published BRT or danfo timetable, so bus and train times are estimates for the hour you leave.{' '}
        {plan.traffic.source === 'simulated'
          ? 'Road traffic is simulated for the demo.'
          : `Road traffic is live from Google${
              plan.traffic.delayMinutes ? `, adding about ${plan.traffic.delayMinutes} minutes to this trip by car` : ''
            }.`}
      </p>
    </div>
  );
}

export function ModeStrip({ legs }: { legs: Leg[] }) {
  const modes = legs.filter((l) => l.mode !== 'walk' || legs.length === 1).filter((l, i, arr) => i === 0 || arr[i - 1].mode !== l.mode);
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[16px]">
      {modes.map((l, i) => {
        const meta = MODE_META[l.mode];
        // A ride or a rental is drawn in ink, which has to follow the theme
        const color = l.mode === 'ride' || l.mode === 'rental' ? 'currentColor' : (l.color ?? meta.line);
        return (
          <span key={i} className="inline-flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-ink/30" aria-hidden="true" />}
            <meta.icon className="h-[18px] w-[18px]" style={{ color }} aria-hidden="true" />
            {l.mode === 'rail' && l.instruction.includes('Line') ? l.instruction.split(' train')[0] : meta.label}
          </span>
        );
      })}
    </span>
  );
}

function OptionRow({ option, to, saving }: { option: TripOption; to: string; saving: number }) {
  const tags = option.tags.filter((t) => t !== 'best');
  return (
    <Link to={to} className="flex items-center gap-3 px-5 py-4 hover:bg-ink/3">
      <div className="min-w-0 flex-1">
        <ModeStrip legs={option.legs} />
        <div className="mt-1 text-[14px] text-muted">
          <span className="num">Arrive {option.arriveAt}</span>
          {tags.length > 0 ? <span className="text-go"> · {TAG_LABEL[tags[0]]}</span> : saving > 0 && <span className="text-go"> · Saves {naira(saving)}</span>}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="num text-[17px] font-medium">{duration(option.minutes)}</div>
        <div className="num mt-0.5 text-[14px] text-muted">{money(option.cost)}</div>
      </div>
    </Link>
  );
}

function TripDetails({ plan, option }: { plan: PlanResponse; option: TripOption }) {
  const saving = savingVsRide(option, plan);
  const [reporting, setReporting] = useState(false);
  const onRoute = [...new Set(option.legs.flatMap((l) => [l.fromId, l.toId]).filter((x): x is string => !!x))];
  return (
    <div>
      <ModeStrip legs={option.legs} />
      <div className="mt-5 grid grid-cols-[auto_auto_auto] justify-between gap-3">
        <Figure label="Time" value={duration(option.minutes)} />
        <Figure label="Cost" value={money(option.cost)} />
        <Figure label="Arrive" value={option.arriveAt} />
      </div>
      <p className="mt-5 text-[15px] leading-relaxed text-muted">
        {option.note}
        {saving > 0 && <span className="text-go"> Saves about {naira(saving)} over a ride.</span>}
      </p>

      <h2 className="mt-9 text-[17px] font-semibold tracking-[-0.01em]">Step by step</h2>
      <ol className="mt-3">
        <Stop label={`Leave ${plan.from.name}`} time={plan.departAt} kind="from" />
        {option.legs.map((leg, i) => (
          <LegRow key={i} leg={leg} />
        ))}
        <Stop label={`Arrive at ${plan.to.name}`} time={option.arriveAt} kind="to" />
      </ol>

      <button type="button" onClick={() => setReporting(true)} className="mt-3 -ml-3 inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[14px] text-muted hover:text-ink">
        <Flag className="h-4 w-4" aria-hidden="true" /> Report a jam, flood or missing bus
      </button>
      <ReportDialog open={reporting} onClose={() => setReporting(false)} suggest={onRoute} />
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        Fares are estimates and can change with fuel prices and demand. Ask the conductor before you board a danfo.
      </p>
    </div>
  );
}

function TripActions({ plan, query, opt }: { plan: PlanResponse; query: TripQuery; opt: string }) {
  const saved = isRouteSaved(useSavedRoutes(), query);
  return (
    <div className="grid grid-cols-[1fr_auto_auto] gap-2">
      <Link to={tripPath({ ...query, opt })} className="hop-press inline-flex h-13 items-center justify-center rounded-full bg-signal px-6 text-[16px] font-semibold text-[#0E0F0C]">
        Start trip
      </Link>
      <button type="button" onClick={() => share(plan)} aria-label="Share this trip" className="grid h-13 w-13 place-items-center rounded-full bg-surface">
        <Share2 className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => toast(toggleRoute({ from: query.from, to: query.to, t: query.t }) ? 'Route saved. Find it in Trips.' : 'Route removed from saved.')}
        aria-label={saved ? 'Remove from saved routes' : 'Save this route'}
        aria-pressed={saved}
        className={`grid h-13 w-13 place-items-center rounded-full bg-surface ${saved ? 'text-signal-deep' : ''}`}
      >
        {saved ? <BookmarkCheck className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
      </button>
    </div>
  );
}

async function share(plan: PlanResponse) {
  const url = window.location.href;
  const text = `${plan.from.name} to ${plan.to.name}, leaving ${plan.departAt}: ${plan.headline}`;
  try {
    if (navigator.share) await navigator.share({ title: 'My trip on Hop', text, url });
    else {
      await navigator.clipboard.writeText(url);
      toast('Trip link copied.');
    }
  } catch {
    /* share sheet dismissed */
  }
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <span className="block">
      <span className="block text-[13px] text-muted">{label}</span>
      <span className="num mt-0.5 block text-[19px] whitespace-nowrap">{value}</span>
    </span>
  );
}

function Stop({ label, time, kind }: { label: string; time: string; kind: 'from' | 'to' }) {
  return (
    <li className="grid grid-cols-[32px_1fr_auto] items-center gap-3 py-1">
      <span className="grid place-items-center" aria-hidden="true">
        <span className={kind === 'from' ? 'h-3.5 w-3.5 rounded-full border-[3px] border-ink' : 'h-3.5 w-3.5 rounded-full bg-signal'} />
      </span>
      <span className="text-[15px] font-medium">{label}</span>
      <span className="num text-[14px] text-muted">{time}</span>
    </li>
  );
}

function LegRow({ leg }: { leg: Leg }) {
  const meta = MODE_META[leg.mode];
  const dashed = leg.mode === 'walk';
  const line = leg.color ?? (leg.mode === 'ride' || leg.mode === 'rental' ? 'var(--color-ink)' : meta.line);
  return (
    <li className="grid grid-cols-[32px_1fr_auto] gap-3">
      <span className="relative flex justify-center" aria-hidden="true">
        <span
          className="absolute inset-y-0 w-[3px] rounded-full"
          style={dashed ? { backgroundImage: 'linear-gradient(#A9A79F 50%, transparent 50%)', backgroundSize: '3px 8px' } : { background: line }}
        />
        <span className="relative mt-4 grid h-8 w-8 place-items-center rounded-full bg-surface ring-4 ring-paper">
          <meta.icon className="h-4 w-4" style={{ color: line }} />
        </span>
      </span>
      <div className="py-4">
        <div className="text-[16px] font-medium">{leg.instruction}</div>
        {leg.ownLane && (
          <span className="mt-0.5 block text-[14px] text-signal-deep">BRT-only lane, clear of other traffic</span>
        )}
        {leg.detail && <div className="mt-0.5 text-[14px] leading-snug text-muted">{leg.detail}</div>}
      </div>
      <div className="py-4 text-right">
        <div className="num text-[14px]">{duration(leg.minutes)}</div>
        {leg.cost && <div className="num mt-0.5 text-[13px] text-muted">{money(leg.cost)}</div>}
      </div>
    </li>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-3" aria-label="Finding the best way…">
      <div className="h-56 rounded-[28px] bg-ink/6" />
      <div className="h-60 rounded-[24px] bg-ink/6" />
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-[20px] bg-surface p-5">
      <p className="text-[15px]">{message}</p>
      <Link to="/app" className="mt-3 inline-flex min-h-11 items-center text-[14px] font-medium text-signal-deep">
        Plan another trip
      </Link>
    </div>
  );
}
