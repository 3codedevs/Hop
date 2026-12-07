import { useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, Footprints, UserRound } from 'lucide-react';
import type { TripOption } from '../../../shared/types';
import { Link } from '../../components/Link';
import { usePlaces, usePlan } from '../api';
import { Choice, Group } from '../Dialog';
import { duration, money, naira } from '../format';
import { planPath } from '../paths';
import { PlacePicker } from '../PlacePicker';
import { driverPlanStore, toast, useDriverPlan, useSavedPlaces, type DriverPlan } from '../store';
import { PageTitle } from '../ui';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const round100 = (n: number) => Math.round(n / 100) * 100;

/** Monday of this week, yyyy-mm-dd, so one-off extra days expire on their own. */
function mondayOf(d = new Date()) {
  const m = new Date(d);
  m.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return m.toISOString().slice(0, 10);
}

/** Same driver, set days, every week. On the other days, Hop plans your own way in. */
export function DriverScreen() {
  const saved = useDriverPlan();
  const home = useSavedPlaces();
  const { data: places = [] } = usePlaces();
  const [draft, setDraft] = useState<DriverPlan>(
    () =>
      saved ?? {
        from: home.home ?? 'yaba',
        to: home.work ?? 'vi',
        workDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        driverDays: ['Mon', 'Tue'],
        goAt: '07:30',
        backAt: '17:30',
        extra: { weekOf: mondayOf(), days: [] },
        paused: false,
        on: new Date().toISOString(),
      },
  );
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const set = (p: Partial<DriverPlan>) => setDraft((d) => ({ ...d, ...p }));
  const thisWeek = mondayOf();
  const extra = draft.extra.weekOf === thisWeek ? draft.extra.days : [];

  const go = usePlan(draft.from && draft.to && draft.from !== draft.to ? { from: draft.from, to: draft.to, t: draft.goAt, prefer: 'best' } : null);
  const back = usePlan(draft.backAt && draft.from !== draft.to ? { from: draft.to, to: draft.from, t: draft.backAt, prefer: 'best' } : null);

  const pick = (opts?: TripOption[]) => ({
    ride: opts?.find((o) => o.mode === 'ride'),
    own: opts?.find((o) => o.mode !== 'ride' && o.mode !== 'rental'),
  });
  const there = pick(go.data?.options);
  const home2 = pick(back.data?.options);

  // A booked driver is priced like a ride-hail at its normal fare, with no surge, fixed for the week
  const perGo = there.ride ? round100(there.ride.cost.min) : 0;
  const perBack = draft.backAt && home2.ride ? round100(home2.ride.cost.min) : 0;
  const perDay = perGo + perBack;
  // This week's total counts one-off extra days too
  const driverCount = draft.workDays.filter((d) => draft.driverDays.includes(d) || extra.includes(d)).length;
  const week = perDay * driverCount;
  const ownWeek = (draft.workDays.length - driverCount) * ((there.own?.cost.max ?? 0) + (draft.backAt ? (home2.own?.cost.max ?? 0) : 0));
  const allRides = perDay * draft.workDays.length;

  const name = (id: string) => places.find((p) => p.id === id)?.name ?? 'Choose a place';
  const isSaved = !!saved && JSON.stringify(saved) === JSON.stringify(draft);
  const valid = draft.from !== draft.to && draft.workDays.length > 0;

  const save = () => {
    const next = { ...draft, driverDays: draft.driverDays.filter((d) => draft.workDays.includes(d)), on: new Date().toISOString() };
    driverPlanStore.set(next);
    setDraft(next);
    toast(next.driverDays.length ? `Done. Your driver comes ${next.driverDays.join(' and ')} at ${next.goAt}, every week.` : 'Saved. Hop will plan every day for you.');
  };
  const toggleExtra = (d: string) => {
    const days = extra.includes(d) ? extra.filter((x) => x !== d) : [...extra, d];
    const next = { ...draft, extra: { weekOf: thisWeek, days } };
    setDraft(next);
    if (saved) driverPlanStore.set(next);
    toast(extra.includes(d) ? `${d}: back on your own this week.` : `${d}: driver added for this week only.`);
  };

  const weekDays = useMemo(() => WEEK.filter((d) => draft.workDays.includes(d)), [draft.workDays]);

  return (
    <div className="shell max-w-3xl py-7 lg:py-10">
      <Link to="/app" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full pr-3 pl-1 text-[14px] text-muted hover:text-ink">
        <ChevronLeft className="h-4 w-4" /> Plan
      </Link>
      <PageTitle kicker="Your week" title="Driver days">
        A driver on the days you want one, and Hop on the days you don’t. Set it once and it repeats every week.
      </PageTitle>

      <div className="mt-6 divide-y divide-line overflow-hidden rounded-[20px] bg-surface ring-1 ring-line">
        {(['from', 'to'] as const).map((k) => (
          <button key={k} type="button" onClick={() => setPicking(k)} className="flex min-h-15 w-full items-center gap-4 px-5 text-left hover:bg-ink/3">
            <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${k === 'from' ? 'border-[3px] border-ink' : 'bg-signal'}`} />
            <span>
              <span className="block text-[12px] text-muted">{k === 'from' ? 'Pick me up at' : 'Take me to'}</span>
              <span className="block text-[16px] font-medium">{name(draft[k])}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <label className="flex min-h-14 flex-col justify-center rounded-2xl bg-surface px-4 py-2 ring-1 ring-line">
          <span className="text-[12px] text-muted">Pickup time</span>
          <input type="time" value={draft.goAt} onChange={(e) => e.target.value && set({ goAt: e.target.value })} className="num bg-transparent text-[15px] font-medium outline-none" />
        </label>
        <label className="flex min-h-14 flex-col justify-center rounded-2xl bg-surface px-4 py-2 ring-1 ring-line">
          <span className="text-[12px] text-muted">Bring me home at</span>
          <span className="flex items-center gap-2">
            <input type="time" value={draft.backAt} onChange={(e) => set({ backAt: e.target.value })} className="num min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none" />
            {draft.backAt && <button type="button" onClick={() => set({ backAt: '' })} className="text-[12px] text-muted underline">One way</button>}
          </span>
        </label>
      </div>

      <div className="mt-5 rounded-[20px] bg-surface p-5 ring-1 ring-line">
        <Group label="Days you go">
          {WEEK.map((d) => (
            <Choice key={d} selected={draft.workDays.includes(d)} onClick={() => set({ workDays: draft.workDays.includes(d) ? draft.workDays.filter((x) => x !== d) : [...draft.workDays, d] })}>{d}</Choice>
          ))}
        </Group>
        <Group label="Days you want a driver">
          {weekDays.map((d) => (
            <Choice key={d} selected={draft.driverDays.includes(d)} onClick={() => set({ driverDays: draft.driverDays.includes(d) ? draft.driverDays.filter((x) => x !== d) : [...draft.driverDays, d] })}>{d}</Choice>
          ))}
        </Group>
      </div>

      {go.error && <p className="mt-3 text-[14px] text-signal-deep">{go.error}</p>}

      {go.data && (
        <>
          <div className="mt-5 rounded-[22px] bg-night p-5 text-[#EDEBE6]" aria-live="polite">
            <span className="text-[13px] text-[#EDEBE6]/60">Your week</span>
            <div className="mt-1 font-serif text-[22px] leading-snug">
              {driverCount ? `Driver ${driverCount} day${driverCount > 1 ? 's' : ''}, Hop the other ${weekDays.length - driverCount}` : 'No driver days, Hop plans every day'}
            </div>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="num text-[28px] leading-none font-light tracking-[-0.02em]">{naira(week + ownWeek)}</span>
              <span className="text-[14px] text-[#EDEBE6]/70">about, a week</span>
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-[#EDEBE6]/75">
              {driverCount > 0 && `Driver days come to ${naira(week)}, at ${naira(perDay)} a day with no surge. `}
              {weekDays.length > driverCount && `Your own days are at most ${naira(ownWeek)} by ${there.own?.title ?? 'public transport'}. `}
              {driverCount < weekDays.length && allRides > week + ownWeek && `A driver every day would be ${naira(allRides)}.`}
            </p>
          </div>

          <h2 className="mt-6 text-[15px] font-semibold">Day by day</h2>
          <ul className="mt-2 divide-y divide-line overflow-hidden rounded-[18px] bg-surface ring-1 ring-line">
            {weekDays.map((d) => {
              const driver = draft.driverDays.includes(d);
              const once = !driver && extra.includes(d);
              return (
                <li key={d} className="flex items-start gap-3 px-4 py-3.5">
                  <span className="num w-10 shrink-0 pt-0.5 text-[15px] font-semibold">{d}</span>
                  <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${driver || once ? 'bg-signal/15 text-signal-deep' : 'bg-ink/6'}`}>
                    {driver || once ? <UserRound className="h-4 w-4" aria-hidden="true" /> : <Footprints className="h-4 w-4" aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1 text-[14px]">
                    {driver || once ? (
                      <>
                        <span className="block font-medium">Driver at <span className="num">{draft.goAt}</span>{draft.backAt && <> and <span className="num">{draft.backAt}</span></>}{once && <span className="font-normal text-muted"> · this week only</span>}</span>
                        <span className="block text-muted">Same driver, waiting outside. <span className="num">{naira(perDay)}</span>, arrive about <span className="num">{there.ride?.arriveAt}</span></span>
                      </>
                    ) : there.own ? (
                      <>
                        <Link to={planPath({ from: draft.from, to: draft.to, t: draft.goAt, prefer: 'best' })} className="block font-medium hover:underline">
                          On your own: {there.own.title} <ArrowRight className="inline h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <span className="block text-muted">
                          Leave <span className="num">{draft.goAt}</span>, arrive about <span className="num">{there.own.arriveAt}</span> · {duration(there.own.minutes)} · <span className="num">{money(there.own.cost)}</span>
                        </span>
                      </>
                    ) : (
                      <span className="text-muted">On your own</span>
                    )}
                  </span>
                  {!driver && (
                    <button type="button" onClick={() => toggleExtra(d)} className="min-h-11 shrink-0 text-[13px] font-medium text-signal-deep">
                      {once ? 'Remove' : 'Add driver'}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={save} disabled={!valid || isSaved} className="hop-press h-13 rounded-full bg-signal text-[15px] font-semibold text-[#0E0F0C] disabled:bg-ink/10 disabled:text-muted">
              {isSaved ? 'Saved, repeats every week' : saved ? 'Save changes' : 'Book my driver days'}
            </button>
            {saved && (
              <button
                type="button"
                onClick={() => {
                  const next = { ...saved, paused: !saved.paused };
                  driverPlanStore.set(next);
                  setDraft(next);
                  toast(next.paused ? 'Paused. No driver comes until you switch it back on.' : 'Back on from tomorrow.');
                }}
                className="h-13 rounded-full border border-line text-[15px] font-medium hover:border-ink/40"
              >
                {saved.paused ? 'Resume' : 'Pause (holiday, sick day)'}
              </button>
            )}
          </div>
          <p className="mt-4 text-[12px] leading-relaxed text-muted">
            Demo: no driver is booked. Driver prices follow Hop’s normal ride-hail fare for that hour, and public transport fares are ranges. Road traffic is simulated.
          </p>
        </>
      )}
      {!go.data && !go.error && draft.from !== draft.to && <div className="mt-5 h-48 animate-pulse rounded-[22px] bg-ink/6" />}
      {draft.from === draft.to && <p className="mt-3 text-[14px] text-signal-deep">Pickup and drop-off are the same place.</p>}

      <PlacePicker
        open={picking !== null}
        title={picking === 'from' ? 'Where should the driver pick you up?' : 'Where are you going?'}
        places={places}
        value={picking ? draft[picking] : ''}
        onPick={(id) => {
          if (picking) set({ [picking]: id });
          setPicking(null);
        }}
        onClose={() => setPicking(null)}
      />
    </div>
  );
}
