import type { LeaveResponse, Prefer } from '../../../shared/types';
import { navigate } from '../../lib/router';
import { brtParam, useApi } from '../api';
import { useCowry } from '../store';
import { Dialog, PrimaryButton } from '../Dialog';
import { duration } from '../format';
import { planPath } from '../paths';

interface Props {
  open: boolean;
  onClose: () => void;
  trip: { from: string; to: string; t: string; prefer: Prefer };
}

/** Door-to-door time for each leave time around yours, with the quickest one picked out. */
export function LeaveTimeDialog({ open, onClose, trip }: Props) {
  const cowry = useCowry();
  const url = open ? `/api/leave?${new URLSearchParams(trip)}${brtParam(cowry)}` : null;
  const { data, error, loading } = useApi<LeaveResponse>(url);
  const asked = data?.slots.find((s) => s.t === data.asked) ?? data?.slots.find((s) => s.t >= trip.t);
  const best = data?.slots.reduce((a, b) => (b.minutes < a.minutes ? b : a));
  const max = data ? Math.max(...data.slots.map((s) => s.minutes)) : 1;
  const min = data ? Math.min(...data.slots.map((s) => s.minutes)) : 0;
  const saving = asked && best ? asked.minutes - best.minutes : 0;
  const go = (t: string) => {
    onClose();
    navigate(planPath({ ...trip, t }));
  };

  return (
    <Dialog
      open={open}
      title="Best time to leave"
      onClose={onClose}
      footer={best && saving >= 5 ? <PrimaryButton onClick={() => go(best.t)}>Plan for {best.t} instead</PrimaryButton> : undefined}
    >
      {loading && <div className="h-56 animate-pulse rounded-2xl bg-ink/6" />}
      {error && <p className="text-[15px] text-signal-deep">{error}</p>}
      {data && best && asked && (
        <>
          <p className="text-[15px] leading-relaxed">
            {saving >= 5 ? (
              <>
                Leave at <span className="num font-semibold">{best.t}</span> and the trip takes <span className="num font-semibold">{duration(best.minutes)}</span>,{' '}
                <span className="font-semibold text-go">{saving} min less</span> than leaving at {asked.t}.
              </>
            ) : (
              <>Leaving at {asked.t} is already about as quick as it gets. Moving your time won’t save more than a few minutes.</>
            )}
          </p>

          <ul className="mt-5 space-y-1.5" aria-label="Trip time by leave time">
            {data.slots.map((s) => {
              const w = 18 + ((s.minutes - min) / Math.max(1, max - min)) * 82;
              const isBest = s.t === best.t;
              const isAsked = s.t === asked.t;
              return (
                <li key={s.t}>
                  <button type="button" onClick={() => go(s.t)} className="group grid w-full grid-cols-[3rem_1fr_4.5rem] items-center gap-3 rounded-lg py-1 text-left" aria-label={`Leave ${s.t}: ${duration(s.minutes)}, arrive ${s.arriveAt}`}>
                    <span className={`num text-[13px] ${isAsked ? 'font-semibold' : 'text-muted'}`}>{s.t}</span>
                    <span className="h-5 rounded-full bg-ink/5">
                      <span
                        className={`block h-full rounded-full transition-opacity group-hover:opacity-80 ${isBest ? 'bg-go' : isAsked ? 'bg-ink' : 'bg-ink/25'}`}
                        style={{ width: `${w}%` }}
                      />
                    </span>
                    <span className={`num text-right text-[13px] ${isBest ? 'font-semibold text-go' : ''}`}>{duration(s.minutes)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[12.5px] text-muted">
            Green is the quickest, black is the time you picked. Tap any row to plan for it. Times come from Hop’s traffic model for a typical weekday.
          </p>
        </>
      )}
    </Dialog>
  );
}
