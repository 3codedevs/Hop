import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, PlaneLanding } from 'lucide-react';
import type { AirportResponse, TripOption } from '../../../shared/types';
import { Link } from '../../components/Link';
import { navigate } from '../../lib/router';
import { brtParam, useApi, usePlaces } from '../api';
import { duration, money } from '../format';
import { HopMap, type MapPoint } from '../HopMap';
import { MapLayout } from '../MapLayout';
import { airportPath, planPath } from '../paths';
import { PlacePicker } from '../PlacePicker';
import { useCowry } from '../store';
import { ModeStrip } from './PlanScreen';

type Flight = 'domestic' | 'international';

/** Flying into Lagos: when you'll be through arrivals, and the best way on from there. */
export function AirportScreen({ params }: { params: URLSearchParams }) {
  const { data: places = [] } = usePlaces();
  const cowry = useCowry();
  const [to, setTo] = useState(params.get('to') ?? '');
  const [land, setLand] = useState(params.get('land') ?? '18:40');
  const [flight, setFlight] = useState<Flight>(params.get('flight') === 'international' ? 'international' : 'domestic');
  const [picking, setPicking] = useState(false);

  const dests = useMemo(() => places.filter((p) => p.id !== 'airport'), [places]);
  const dest = places.find((p) => p.id === to);
  const airport = places.find((p) => p.id === 'airport');

  useEffect(() => {
    navigate(airportPath({ to: to || undefined, land, flight }), { replace: true });
  }, [to, land, flight]);

  const url = to ? `/api/airport?${new URLSearchParams({ to, land, flight })}${brtParam(cowry)}` : null;
  const { data, error, loading } = useApi<AirportResponse>(url);

  const points = useMemo<MapPoint[]>(() => {
    const pts: MapPoint[] = [];
    if (airport) pts.push({ lngLat: airport.lngLat, kind: 'from' });
    if (dest) pts.push({ lngLat: dest.lngLat, kind: 'to' });
    return pts;
  }, [airport, dest]);

  return (
    <>
      <MapLayout
        initialSnap="half"
        map={(padding) => <HopMap legs={data?.meet.legs} points={points} time={data?.outAt ?? land} padding={padding} view="clean" connect />}
        header={
          <div className="flex items-start gap-2">
            <Link to="/app" aria-label="Back to plan a trip" className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5">
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <div className="pt-1">
              <h1 className="font-serif text-[28px] leading-tight font-normal">Flying into Lagos</h1>
              <p className="mt-0.5 text-[14px] text-muted">Murtala Muhammed Airport, Ikeja</p>
            </div>
          </div>
        }
      >
        <div className="grid grid-cols-2 gap-1 rounded-full bg-ink/5 p-1" role="group" aria-label="Flight type">
          {(['domestic', 'international'] as const).map((k) => (
            <button key={k} type="button" aria-pressed={flight === k} onClick={() => setFlight(k)} className={`min-h-11 rounded-full text-[15px] capitalize ${flight === k ? 'bg-surface font-medium shadow-sm' : 'text-muted hover:text-ink'}`}>
              {k}
            </button>
          ))}
        </div>
        <div className="mt-3 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
          <button type="button" onClick={() => setPicking(true)} className="flex min-h-16 w-full items-center gap-4 px-5 text-left hover:bg-ink/3">
            <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full bg-signal" />
            <span className={`min-w-0 flex-1 truncate text-[17px] ${dest ? 'font-medium' : 'text-muted'}`}>{dest?.name ?? 'Choose where you’re going'}</span>
          </button>
          <label className="flex min-h-15 items-center gap-3.5 px-5 text-[16px]">
            <PlaneLanding className="-mx-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <span className="flex-1">Lands at</span>
            <input type="time" value={land} onChange={(e) => e.target.value && setLand(e.target.value)} className="num h-11 bg-transparent text-right text-muted outline-none focus-visible:text-ink" />
          </label>
        </div>

        {error && <p className="mt-3 text-[14px] text-signal-deep">{error}</p>}
        {!to && (
          <p className="mt-5 px-1 text-[15px] leading-relaxed text-muted">Hop works out when you’ll be through arrivals, then the best way on from there.</p>
        )}
        {loading && <div className="mt-5 h-48 animate-pulse rounded-[22px] bg-ink/6" />}
        {data && <AirportResult data={data} />}
      </MapLayout>

      <PlacePicker
        open={picking}
        title="Where are you going?"
        places={dests}
        value={to}
        onPick={(id) => {
          setTo(id);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </>
  );
}

function AirportResult({ data }: { data: AirportResponse }) {
  const others = data.plan.options.filter((o) => o.mode !== 'rental');
  return (
    <div className="mt-5">
      <div className="rounded-[28px] bg-surface p-6" aria-live="polite">
        <span className="text-[14px] font-medium text-signal-deep">
          Through arrivals about <span className="num">{data.outAt}</span>
        </span>
        <p className="mt-1 font-serif text-[22px] leading-snug">{data.advice}</p>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          About {data.clearMinutes} minutes for {data.flight === 'international' ? 'immigration, bags and customs' : 'bags and the walk out'} on a normal day.
        </p>
      </div>

      <h2 className="mt-9 px-1 text-[17px] font-semibold tracking-[-0.01em]">Ways on from the airport</h2>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
        <Row option={data.meet} />
        {others.map((o) => (
          <Row key={o.id} option={o} to={planPath({ from: 'airport', to: data.plan.to.id, t: data.outAt, opt: o.id })} />
        ))}
      </ul>

      <p className="mt-5 text-[13px] leading-relaxed text-muted">
        Times start when you’re through arrivals. Fares and the airport toll are estimates, the driver booking is a demo, and road traffic is simulated.
      </p>
    </div>
  );
}

function Row({ option, to }: { option: TripOption; to?: string }) {
  const body = (
    <>
      <div className="min-w-0 flex-1">
        {option.id === 'meet' ? <div className="text-[16px]">{option.title}</div> : <ModeStrip legs={option.legs} />}
        <div className="mt-1 text-[14px] text-muted">
          <span className="num">Arrive {option.arriveAt}</span>
          {option.id === 'meet' && <span className="ml-2">{option.note}</span>}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="num text-[17px] font-medium">{duration(option.minutes)}</div>
        <div className="num mt-0.5 text-[14px] text-muted">{money(option.cost)}</div>
      </div>
    </>
  );
  const cls = `flex items-center gap-3 px-5 py-4 ${to ? 'hover:bg-ink/3' : ''}`;
  return <li>{to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
}
