import { useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, Footprints, UserRound } from 'lucide-react';
import type { TripOption } from '../../../shared/types';
import { Link } from '../../components/Link';
import { usePlaces, usePlan } from '../api';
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
const flip = (list: string[], d: string) => (list.includes(d) ? list.filter((x) => x !== d) : [...list, d]);

/** Round day buttons, all on one line. */
function Days({ label, days, on, onToggle }: { label: string; days: readonly string[]; on: string[]; onToggle: (d: string) => void }) {
  return (
    <div className="mt-8" role="group" aria-label={label}>
      <h2 className="px-1 text-[17px] font-semibold tracking-[-0.01em]">{label}</h2>
      <div className="mt-3 grid max-w-sm grid-cols-7">
        {days.map((d) => (
          <button key={d} type="button" aria-pressed={on.includes(d)} onClick={() => onToggle(d)} className={`hop-press h-11 w-11 rounded-full text-[13px] ${on.includes(d) ? 'bg-ink font-semibold text-paper' : 'bg-surface text-muted'}`}>
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}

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
      <PageTitle title="Driver days">
        A driver on the days you choose, Hop on the rest. It repeats every week.
      </PageTitle>

      <div className="mt-7 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
        {(['from', 'to'] as const).map((k) => (
          <button key={k} type="button" onClick={() => setPicking(k)} className="flex min-h-15 w-full items-center gap-4 px-5 text-left hover:bg-ink/3">
            <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${k === 'from' ? 'border-[3px] border-ink' : 'bg-signal'}`} />
            <span>
              <span className="block text-[13px] text-muted">{k === 'from' ? 'Pick me up at' : 'Take me to'}</span>
              <span className="block text-[16px] font-medium">{name(draft[k])}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="mt-3 divide-y divide-line overflow-hidden rounded-[24px] bg-surface text-[16px]">
        <label className="flex min-h-15 items-center justify-between gap-4 px-5">
          <span>Pickup</span>
          <input type="time" value={draft.goAt} onChange={(e) => e.target.value && set({ goAt: e.target.value })} className="num h-11 bg-transparent text-right text-muted outline-none focus-visible:text-ink" />
        </label>
        <label className="flex min-h-15 cursor-pointer items-center justify-between gap-4 px-5">
          <span>Bring me home too</span>
          <input type="checkbox" role="switch" checked={!!draft.backAt} onChange={(e) => set({ backAt: e.target.checked ? '17:30' : '' })} className="hop-switch" />
        </label>
        {draft.backAt && (
          <label className="flex min-h-15 items-center justify-between gap-4 px-5">
            <span>Leave for home</span>
            <input type="time" value={draft.backAt} onChange={(e) => e.target.value && set({ backAt: e.target.value })} className="num h-11 bg-transparent text-right text-muted outline-none focus-visible:text-ink" />
          </label>
        )}
      </div>

      <Days label="Days you go" days={WEEK} on={draft.workDays} onToggle={(d) => set({ workDays: flip(draft.workDays, d) })} />
      <Days label="Days you want a driver" days={weekDays} on={draft.driverDays} onToggle={(d) => set({ driverDays: flip(draft.driverDays, d) })} />

      {go.error && <p className="mt-3 text-[14px] text-signal-deep">{go.error}</p>}

      {go.data && (
        <>
          <div className="mt-9 rounded-[28px] bg-surface p-6" aria-live="polite">
            <div className="font-serif text-[26px] leading-tight">
              {driverCount ? `Driver ${driverCount} day${driverCount > 1 ? 's' : ''}, Hop the other ${weekDays.length - driverCount}` : 'No driver days, Hop plans every day'}
            </div>
            <div className="mt-4 text-[15px] text-muted">
              About <span className="num text-[22px] text-ink">{naira(week + ownWeek)}</span> a week
            </div>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              {driverCount > 0 && `Driver days come to ${naira(week)}, at ${naira(perDay)} a day with no surge. `}
              {weekDays.length > driverCount && `Your own days are at most ${naira(ownWeek)} by ${there.own?.title ?? 'public transport'}. `}
              {driverCount < weekDays.length && allRides > week + ownWeek && `A driver every day would be ${naira(allRides)}.`}
            </p>
          </div>

          <h2 className="mt-9 px-1 text-[17px] font-semibold tracking-[-0.01em]">Day by day</h2>
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
            {weekDays.map((d) => {
              const driver = draft.driverDays.includes(d);
              const once = !driver && extra.includes(d);
              return (
                <li key={d} className="flex items-start gap-3 px-5 py-4">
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
                        <Link to={planPath({ from: draft.from, to: draft.to, t: draft.goAt, prefer: 'best' })} className="-my-1 block py-1 font-medium hover:underline">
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
                className="h-13 rounded-full text-[15px] font-medium bg-ink/6 hover:bg-ink/10"
              >
                {saved.paused ? 'Resume' : 'Pause (holiday, sick day)'}
              </button>
            )}
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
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
