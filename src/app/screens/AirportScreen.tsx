import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, PlaneLanding } from 'lucide-react';
import type { AirportResponse, TripOption } from '../../../shared/types';
import { Link } from '../../components/Link';
import { navigate } from '../../lib/router';
import { brtParam, useApi, usePlaces } from '../api';
import { Choice } from '../Dialog';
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
              <h1 className="font-serif text-[24px] leading-tight font-normal">Flying into Lagos</h1>
              <p className="mt-0.5 text-[13px] text-muted">From Murtala Muhammed Airport, Ikeja</p>
            </div>
          </div>
        }
      >
        <div className="rounded-[20px] bg-surface ring-1 ring-line">
          <button type="button" onClick={() => setPicking(true)} className="flex min-h-16 w-full items-center gap-4 px-5 text-left">
            <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full bg-signal" />
            <span className="min-w-0">
              <span className="block text-[12px] text-muted">Going to</span>
              <span className={`block truncate text-[17px] ${dest ? 'font-medium' : 'text-muted'}`}>{dest?.name ?? 'Choose where you’re going'}</span>
            </span>
          </button>
        </div>

        <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-2">
          <label className="flex min-h-14 flex-col justify-center rounded-2xl bg-surface px-4 py-2 ring-1 ring-line">
            <span className="text-[12px] text-muted">Your flight lands</span>
            <input type="time" value={land} onChange={(e) => e.target.value && setLand(e.target.value)} className="num bg-transparent text-[15px] font-medium outline-none" />
          </label>
          <div className="flex gap-1.5" role="group" aria-label="Flight type">
            <Choice selected={flight === 'domestic'} onClick={() => setFlight('domestic')}>Domestic</Choice>
            <Choice selected={flight === 'international'} onClick={() => setFlight('international')}>International</Choice>
          </div>
        </div>

        {error && <p className="mt-3 text-[14px] text-signal-deep">{error}</p>}
        {!to && (
          <p className="mt-5 flex items-start gap-3 rounded-2xl bg-ink/5 p-4 text-[14px] leading-relaxed text-ink/80">
            <PlaneLanding className="mt-0.5 h-5 w-5 shrink-0 text-signal-deep" aria-hidden="true" />
            Tell Hop when you land and where you’re headed. It works out when you’ll be through arrivals, then whether a driver waiting with your name beats a ride-hail from the pickup point.
          </p>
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
      <div className="rounded-[22px] bg-night p-5 text-[#EDEBE6]" aria-live="polite">
        <span className="text-[13px] text-[#EDEBE6]/60">
          Land <span className="num">{data.landAt}</span> · through arrivals about <span className="num">{data.outAt}</span>
        </span>
        <p className="mt-2 font-serif text-[21px] leading-snug">{data.advice}</p>
        <p className="mt-3 text-[13px] text-[#EDEBE6]/60">
          About {data.clearMinutes} minutes for {data.flight === 'international' ? 'immigration, bags and customs' : 'bags and the walk out'} on a normal day.
        </p>
      </div>

      <h2 className="mt-5 text-[15px] font-semibold">Ways on from the airport</h2>
      <ul className="mt-2 space-y-2">
        <Row option={data.meet} highlight />
        {others.map((o) => (
          <Row key={o.id} option={o} to={planPath({ from: 'airport', to: data.plan.to.id, t: data.outAt, opt: o.id })} />
        ))}
      </ul>

      <p className="mt-5 text-[12px] leading-relaxed text-muted">
        Times start when you’re through arrivals. Fares and the airport toll are estimates, the driver booking is a demo, and road traffic is simulated.
      </p>
    </div>
  );
}

function Row({ option, to, highlight }: { option: TripOption; to?: string; highlight?: boolean }) {
  const body = (
    <>
      <div className="min-w-0 flex-1">
        {option.id === 'meet' ? <div className="text-[15px] font-medium">{option.title}</div> : <ModeStrip legs={option.legs} />}
        <div className="mt-1.5 text-[13px] text-muted">
          <span className="num">Arrive {option.arriveAt}</span>
          {option.id === 'meet' && <span className="ml-2">{option.note}</span>}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="num text-[19px] font-medium tracking-[-0.01em]">{duration(option.minutes)}</div>
        <div className="num text-[13px] text-muted">{money(option.cost)}</div>
      </div>
      {to && <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />}
    </>
  );
  const cls = `flex items-center gap-3 rounded-[18px] bg-surface p-4 ring-1 ${highlight ? 'ring-2 ring-ink' : 'ring-line hover:ring-ink/40'}`;
  return <li>{to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
}
