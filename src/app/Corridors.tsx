import type { Corridor } from '../../shared/types';
import { Link } from '../components/Link';
import { duration } from './format';
import { planPath } from './paths';
import { LEVEL } from './traffic';

/** The busier direction of each road, as plain rows. The live map has both directions. */
export function CorridorRows({ corridors, time }: { corridors: Corridor[]; time: string }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
      {corridors.map((c) => {
        const w = c.ways.reduce((a, b) => (RANK.indexOf(b.level) > RANK.indexOf(a.level) ? b : a));
        return (
          <li key={c.id}>
            <Link to={planPath({ from: w.fromId, to: w.toId, t: time, prefer: 'best' })} className="flex min-h-16 items-center justify-between gap-4 px-5 py-2.5 hover:bg-ink/3">
              <span className="min-w-0">
                <span className="block truncate text-[16px]">{c.name}</span>
                <span className="block truncate text-[14px] text-muted">To {w.toward}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-[14px] text-muted">
                <span className="h-2 w-2 rounded-full" style={{ background: LEVEL[w.level].dot }} aria-hidden="true" />
                {LEVEL[w.level].label}
                <span className="num text-[15px] text-ink">{duration(w.minutes)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
const RANK = ['clear', 'moderate', 'heavy', 'gridlock'];

/** One road, both directions, with a tap-through to plan that exact trip. */
export function CorridorCard({ corridor, time, className = '' }: { corridor: Corridor; time: string; className?: string }) {
  return (
    <div className={`rounded-[24px] bg-surface px-5 py-4 ${className}`}>
      <div className="text-[16px] font-medium tracking-[-0.01em]">{corridor.name}</div>
      <ul className="mt-1">
        {corridor.ways.map((w) => (
          <li key={w.toId}>
            <Link
              to={planPath({ from: w.fromId, to: w.toId, t: time, prefer: 'best' })}
              className="flex min-h-11 items-center justify-between gap-3 text-[14px]"
              aria-label={`Plan ${corridor.name} toward ${w.toward}: ${LEVEL[w.level].label}, about ${w.minutes} minutes`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: LEVEL[w.level].dot }} aria-hidden="true" />
                <span className="truncate">To {w.toward}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5 text-muted">
                <span>{LEVEL[w.level].label}</span>
                <span className="num text-ink">{duration(w.minutes)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
