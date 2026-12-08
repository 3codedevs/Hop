import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, Plus, Share2, Users, X } from 'lucide-react';
import type { DayResponse, DayTotal, DayWay, Money } from '../../../shared/types';
import { Link } from '../../components/Link';
import { navigate } from '../../lib/router';
import { brtParam, useApi, usePlaces } from '../api';
import { duration, money, naira } from '../format';
import { HopMap, type MapPoint } from '../HopMap';
import { MapLayout } from '../MapLayout';
import { DEMO_DAY, dayPath } from '../paths';
import { PlacePicker } from '../PlacePicker';
import { toast, useCowry } from '../store';

const STAYS = [
  { value: '15', label: '15 min, a quick drop' },
  { value: '30', label: '30 min' },
  { value: '60', label: '1 hour' },
  { value: '120', label: '2 hours' },
];
const MAX_STOPS = 8;
const mid = (m: Money) => (m.min + m.max) / 2;

/** A day of stops, compared four ways: public transport, ride-hail, a rented car, or a car with a driver. */
export function DayScreen({ params }: { params: URLSearchParams }) {
  const { data: places = [] } = usePlaces();
  const cowry = useCowry();
  const [stops, setStops] = useState<string[]>(() => {
    const s = (params.get('stops') ?? '').split(',').filter(Boolean);
    return s.length >= 2 ? s : ['', '', ''];
  });
  const [t, setT] = useState(params.get('t') ?? '09:00');
  const [stay, setStay] = useState(params.get('stay') ?? '60');
  const [people, setPeople] = useState(() => Math.min(6, Math.max(1, Number(params.get('ppl')) || 1)));
  const [picking, setPicking] = useState<number | null>(null);

  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const filled = stops.filter(Boolean);
  const stopsKey = filled.join(',');
  const repeat = filled.some((id, i) => i > 0 && id === filled[i - 1]);
  const ready = filled.length >= 2 && !repeat;

  // Keep the day in the URL so it can be shared and reloaded
  useEffect(() => {
    navigate(dayPath({ stops: filled.length ? filled : undefined, t, stay, ppl: String(people) }), { replace: true });
  }, [stopsKey, t, stay, people]); // eslint-disable-line react-hooks/exhaustive-deps

  const url = ready ? `/api/day?${new URLSearchParams({ stops: filled.join(','), t, stay })}${brtParam(cowry)}` : null;
  const { data, error, loading } = useApi<DayResponse>(url);

  const shownWay: DayWay = data?.pick ?? 'transit';
  const legs = useMemo(() => {
    if (!data) return undefined;
    return data.legs.flatMap((l) => (shownWay === 'transit' ? l.transit.legs : l.ride.legs));
  }, [data, shownWay]);
  const points = useMemo<MapPoint[]>(() => {
    const ps = stopsKey.split(',').map((id) => byId.get(id)).filter((p) => !!p);
    return ps.map((p, i) => ({ lngLat: p.lngLat, kind: i === 0 ? 'from' : i === ps.length - 1 ? 'to' : 'stop' }));
  }, [stopsKey, byId]);

  const setStop = (i: number, id: string) => setStops((s) => s.map((x, j) => (j === i ? id : x)));
  const removeStop = (i: number) => setStops((s) => s.filter((_, j) => j !== i));

  return (
    <>
      <MapLayout
        initialSnap="half"
        map={(padding) => <HopMap legs={legs} points={points} time={t} padding={padding} view="clean" />}
        header={
          <div className="flex items-start gap-2">
            <Link to="/app" aria-label="Back to plan a trip" className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5">
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <div className="pt-1">
              <h1 className="font-serif text-[24px] leading-tight font-normal">Plan your day</h1>
              <p className="mt-0.5 text-[13px] text-muted">Every stop, four ways. Hop says whether to ride or rent.</p>
            </div>
          </div>
        }
      >
        <ol className="relative rounded-[20px] bg-surface ring-1 ring-line">
          {stops.map((id, i) => {
            const place = byId.get(id);
            const last = i === stops.length - 1;
            return (
              <li key={i} className={`flex items-center gap-2 pr-2 ${i > 0 ? 'border-t border-line' : ''}`}>
                <button type="button" onClick={() => setPicking(i)} className="flex min-h-15 flex-1 items-center gap-4 px-5 text-left">
                  <span
                    aria-hidden="true"
                    className={`h-3 w-3 shrink-0 rounded-full ${i === 0 ? 'border-[3px] border-ink' : last ? 'bg-signal' : 'border-[3px] border-signal'}`}
                  />
                  <span className="min-w-0">
                    <span className="block text-[12px] text-muted">{i === 0 ? 'Start' : last ? 'Last stop' : `Stop ${i}`}</span>
                    <span className={`block truncate text-[16px] ${place ? 'font-medium' : 'text-muted'}`}>{place?.name ?? 'Choose a place'}</span>
                  </span>
                </button>
                {stops.length > 2 && (
                  <button type="button" onClick={() => removeStop(i)} aria-label={`Remove ${place?.name ?? 'this stop'}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-ink">
                    <X className="h-4 w-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        {stops.length < MAX_STOPS && (
          <button type="button" onClick={() => setStops((s) => [...s, ''])} className="mt-2 -ml-3 inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[14px] font-medium text-signal-deep hover:bg-ink/5">
            <Plus className="h-4 w-4" aria-hidden="true" /> Add a stop
          </button>
        )}

        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="flex min-h-14 flex-col justify-center rounded-2xl bg-surface px-4 py-2 ring-1 ring-line">
            <span className="text-[12px] text-muted">Start at</span>
            <input type="time" value={t} onChange={(e) => e.target.value && setT(e.target.value)} className="num bg-transparent text-[15px] font-medium outline-none" />
          </label>
          <label className="flex min-h-14 flex-col justify-center rounded-2xl bg-surface px-4 py-2 ring-1 ring-line">
            <span className="text-[12px] text-muted">At each stop</span>
            <select value={stay} onChange={(e) => setStay(e.target.value)} className="w-full appearance-none bg-transparent text-[15px] font-medium outline-none">
              {STAYS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-2 flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-2 ring-1 ring-line">
          <span className="flex items-center gap-2 text-[14px]">
            <Users className="h-4 w-4 text-muted" aria-hidden="true" /> Who’s going?
          </span>
          <span className="flex items-center gap-1" role="group" aria-label="Number of people">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={people === n}
                onClick={() => setPeople(n)}
                className={`num grid h-9 w-9 place-items-center rounded-full text-[14px] ${people === n ? 'bg-ink font-semibold text-paper' : 'text-muted hover:bg-ink/5'}`}
              >
                {n}
              </button>
            ))}
          </span>
        </div>

        {repeat && <p className="mt-3 text-[14px] text-signal-deep">Two stops in a row are the same place.</p>}
        {error && <p className="mt-3 text-[14px] text-signal-deep">{error}</p>}
        {!ready && !repeat && (
          <button
            type="button"
            onClick={() => {
              setStops(DEMO_DAY.stops);
              setT(DEMO_DAY.t);
              setStay(DEMO_DAY.stay);
            }}
            className="group mt-5 block w-full rounded-[20px] bg-night p-5 text-left text-[#EDEBE6]"
          >
            <span className="text-[13px] text-[#EDEBE6]/60">Try a day of errands</span>
            <span className="mt-1 block font-serif text-[22px] leading-tight">Ikeja, Yaba, VI, Lekki and back</span>
            <span className="mt-1 flex items-center justify-between gap-4 text-[14px] text-[#EDEBE6]/70">
              <span>Five trips from 09:00. Is one car cheaper than five rides?</span>
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        )}
        {loading && <div className="mt-5 h-48 animate-pulse rounded-[22px] bg-ink/6" />}
        {data && <DayResult day={data} people={people} />}
      </MapLayout>

      <PlacePicker
        open={picking !== null}
        title={picking === 0 ? 'Where do you start?' : 'Where are you going?'}
        places={places}
        value={picking !== null ? stops[picking] : ''}
        onPick={(id) => {
          if (picking !== null) setStop(picking, id);
          setPicking(null);
        }}
        onClose={() => setPicking(null)}
      />
    </>
  );
}

function DayResult({ day, people }: { day: DayResponse; people: number }) {
  const pick = day.totals.find((x) => x.way === day.pick)!;
  const rv = day.rentVsRide;
  return (
    <div className="mt-5">
      {people > 1 && <Split day={day} people={people} />}
      <div className="rounded-[22px] bg-night p-5 text-[#EDEBE6]" aria-live="polite">
        <span className="text-[13px] text-[#EDEBE6]/60">Hop’s pick for the day</span>
        <div className="mt-1 font-serif text-[24px] leading-tight">{day.headline}</div>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="num text-[28px] leading-none font-light tracking-[-0.02em]">{money(pick.cost)}</span>
          <span className="num text-[15px] text-[#EDEBE6]/75">{duration(pick.minutes)} on the road</span>
        </div>
        <p className="mt-3 text-[14px] leading-relaxed text-[#EDEBE6]/75">{day.reason}</p>
      </div>

      <section className="mt-3 rounded-[20px] bg-surface p-5 ring-1 ring-line">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold">Ride or rent?</h2>
          <span className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${rv.winner === 'rent' ? 'bg-go/15 text-go' : 'bg-ink/6'}`}>
            {rv.winner === 'rent' ? `Renting saves ${naira(rv.saving)}` : `Rides save ${naira(rv.saving)}`}
          </span>
        </div>
        <p className="mt-2 text-[14px] leading-relaxed text-ink/80">{rv.summary}</p>
        {rv.winner === 'rent' && (
          <Link to="/app/rent" className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-signal-deep">
            See cars for the day <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </section>

      <h2 className="mt-5 text-[15px] font-semibold">The whole day, four ways</h2>
      <ul className="mt-2 space-y-2">
        {[...day.totals].sort((a, b) => mid(a.cost) - mid(b.cost)).map((x) => (
          <TotalRow key={x.way} total={x} pick={x.way === day.pick} cheapest={x.way === day.cheapest} />
        ))}
      </ul>

      <h2 className="mt-5 text-[15px] font-semibold">Trip by trip</h2>
      <ol className="mt-2 divide-y divide-line overflow-hidden rounded-[18px] bg-surface ring-1 ring-line">
        {day.legs.map((l, i) => (
          <li key={i} className="px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[15px] font-medium">
                {l.from.name} <span className="font-normal text-muted">to</span> {l.to.name}
              </span>
              <span className="num shrink-0 text-[13px] text-muted">{l.departAt}</span>
            </div>
            <div className="mt-1 grid grid-cols-2 gap-2 text-[13px] text-muted">
              <span>
                {l.transit.title}: <span className="num text-ink">{money(l.transit.cost)}</span>, {duration(l.transit.minutes)}
              </span>
              <span>
                Ride-hail: <span className="num text-ink">{money(l.ride.cost)}</span>, {duration(l.ride.minutes)}
              </span>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-5 text-[12px] leading-relaxed text-muted">
        Each trip is planned for the hour you’d be on it, leaving each stop after your time there. Fares, fuel and parking are estimates for {day.km} km, and road traffic is
        simulated for the demo.
      </p>
    </div>
  );
}

function TotalRow({ total, pick, cheapest }: { total: DayTotal; pick: boolean; cheapest: boolean }) {
  return (
    <li className={`rounded-[18px] bg-surface p-4 ring-1 ${pick ? 'ring-2 ring-ink' : 'ring-line'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[15px] font-medium">{total.title}</div>
          <div className="mt-0.5 text-[12.5px] text-muted">
            {pick && <span className="mr-2 font-medium text-ink">Hop’s pick</span>}
            {cheapest && <span className="mr-2 font-medium text-go">Cheapest</span>}
            {total.breakdown.join(' · ')}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="num text-[17px] font-medium">{money(total.cost)}</div>
          <div className="num text-[13px] text-muted">{duration(total.minutes)}</div>
        </div>
      </div>
    </li>
  );
}

/** Seats per vehicle: a ride-hail or a driven car takes 4 of you, a car you drive yourself takes 5. */
const SEATS: Record<DayWay, number> = { transit: 1, ride: 4, selfDrive: 5, withDriver: 4 };

/** The same day for a group: rides and cars are shared, bus fares are not. */
function splitDay(day: DayResponse, people: number) {
  return day.totals
    .map((x) => {
      const vehicles = x.way === 'transit' ? people : Math.ceil(people / SEATS[x.way]);
      const total = mid(x.cost) * vehicles;
      const each = Math.round(total / people / 50) * 50;
      return { ...x, vehicles, total, each, score: x.minutes * 30 + each };
    })
    .sort((a, b) => a.score - b.score);
}

function Split({ day, people }: { day: DayResponse; people: number }) {
  const rows = splitDay(day, people);
  const best = rows[0];
  const transit = rows.find((r) => r.way === 'transit')!;
  const unit = (r: (typeof rows)[number]) =>
    r.way === 'transit' ? 'everyone pays their own fare' : r.vehicles > 1 ? `${r.vehicles} ${r.way === 'ride' ? 'rides' : 'cars'} for ${people} people` : `one ${r.way === 'ride' ? 'ride' : 'car'}, ${people} people`;

  const share = async () => {
    const text = [
      `Our day (${day.stops.map((s) => s.name).join(' → ')}), from ${day.startAt}:`,
      `${best.title}: ${naira(best.each)} each, ${naira(best.total)} in total.`,
      best.way !== 'transit' ? `Public transport would be about ${naira(transit.each)} each but ${duration(transit.minutes - best.minutes)} longer on the road.` : '',
      'Worked out with Hop',
    ].filter(Boolean).join('\n');
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        toast('Copied. Paste it in your group chat.');
      }
    } catch {
      /* closed the share sheet */
    }
  };

  return (
    <section className="mb-3 rounded-[22px] bg-signal/12 p-5 ring-1 ring-signal/30" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[13px] text-muted">Split {people} ways</span>
          <div className="mt-1 font-serif text-[22px] leading-snug">
            {best.title}: <span className="num">{naira(best.each)}</span> each
          </div>
        </div>
        <button type="button" onClick={() => void share()} aria-label="Share the split" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface ring-1 ring-line hover:ring-ink/40">
          <Share2 className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2 text-[14px] leading-relaxed text-ink/80">
        {best.way === 'transit'
          ? `Even split ${people} ways, public transport is the best deal for this day.`
          : `Shared between ${people}, it beats everyone taking their own bus by ${duration(Math.max(0, transit.minutes - best.minutes))} on the road${best.each <= transit.each ? ', and it’s cheaper too' : `, for ${naira(best.each - transit.each)} more each`}.`}
      </p>
      <ul className="mt-3 divide-y divide-ink/10 text-[14px]">
        {rows.map((r) => (
          <li key={r.way} className="flex items-baseline justify-between gap-3 py-2">
            <span>
              <span className="font-medium">{r.title}</span>
              <span className="block text-[12.5px] text-muted">{unit(r)} · {duration(r.minutes)}</span>
            </span>
            <span className="num shrink-0 text-right">
              <span className="block font-semibold">{naira(r.each)}</span>
              <span className="block text-[12px] text-muted">each</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
