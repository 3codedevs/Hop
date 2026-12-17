import { useState } from 'react';
import { usePlaces } from '../api';
import { REPORT_KINDS } from '../features/data';
import { ReportDialog } from '../features/ReportDialog';
import { Flag } from 'lucide-react';
import { CorridorCard } from '../Corridors';
import { lagosNow } from '../format';
import { HopMap } from '../HopMap';
import { MapLayout } from '../MapLayout';
import { useNetwork } from '../traffic';
import { useReports } from '../store';

const toMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const toClock = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const FIRST = 5 * 60;
const LAST = 23 * 60;

/** The whole network on Hop's map, with traffic you can scrub through the day. */
export function MapScreen() {
  const [minutes, setMinutes] = useState(() => Math.min(LAST, Math.max(FIRST, Math.round(toMinutes(lagosNow()) / 15) * 15)));
  const time = toClock(minutes);
  const { data: net } = useNetwork(time);
  const [reporting, setReporting] = useState(false);
  const reports = useReports();
  const { data: places = [] } = usePlaces();

  return (
    <MapLayout
      initialSnap="peek"
      map={(padding) => <HopMap time={time} padding={padding} switcher />}
      header={
        <div>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[14px] text-muted">Lagos traffic, simulated</p>
              <div className="num mt-1 text-[40px] leading-none font-light tracking-[-0.02em]">{time}</div>
            </div>
            <button type="button" onClick={() => setReporting(true)} className="hop-press inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4.5 text-[15px]">
              <Flag className="h-4 w-4" aria-hidden="true" /> Report
            </button>
          </div>
          <input
            type="range"
            min={FIRST}
            max={LAST}
            step={15}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label="Time of day"
            aria-valuetext={time}
            className="hop-range hop-range-light mt-4 w-full"
          />
          <div className="mt-2 flex justify-between text-[13px] text-muted">
            <span>Morning</span>
            <span>Afternoon</span>
            <span>Night</span>
          </div>
        </div>
      }
    >
      <h2 className="mt-3 px-1 text-[17px] font-semibold tracking-[-0.01em]">Main roads</h2>
      <p className="mt-0.5 px-1 text-[14px] text-muted">Tap a direction to plan that trip.</p>
      <div className="mt-3 grid gap-3">
        {net?.corridors.map((c) => <CorridorCard key={c.id} corridor={c} time={time} />)}
      </div>
      {reports.length > 0 && (
        <>
          <h2 className="mt-9 px-1 text-[17px] font-semibold tracking-[-0.01em]">Your reports</h2>
          <ul className="mt-2 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
            {reports.slice(0, 5).map((r) => (
              <li key={r.id} className="px-5 py-3.5 text-[15px]">
                {REPORT_KINDS.find((k) => k.id === r.kind)?.label} near <span className="font-medium">{places.find((p) => p.id === r.placeId)?.name}</span>
                {r.note && <span className="block text-[13px] text-muted">“{r.note}”</span>}
              </li>
            ))}
          </ul>
        </>
      )}
      <ReportDialog open={reporting} onClose={() => setReporting(false)} />
    </MapLayout>
  );
}
