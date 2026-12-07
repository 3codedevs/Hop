import { useState } from 'react';
import { BadgeCheck, Camera, CircleAlert, Star } from 'lucide-react';
import { naira } from '../format';
import { requestsStore, toast, useChecks, useListings, useRequests, type RentRequest } from '../store';
import { CarCheckDialog } from './CarCheck';
import { RENTERS, dayList, makeRequest, nextFree, nice, overlaps } from './rentRequests';

export function OwnerRequests() {
  const listings = useListings();
  const requests = useRequests();
  const checks = useChecks();
  const [checking, setChecking] = useState<RentRequest | null>(null);
  if (!listings.length) return null;

  const accepted = requests.filter((r) => r.status === 'accepted');
  const clash = (r: RentRequest) => accepted.find((a) => a.id !== r.id && overlaps(a, r));
  const pending = requests.filter((r) => r.status === 'pending');

  const answer = (r: RentRequest, yes: boolean) => {
    requestsStore.set(requestsStore.get().map((x) => (x.id === r.id ? { ...x, status: yes ? 'accepted' : 'declined' } : x)));
    toast(yes ? `Accepted. ${r.renter.name} has been told, and ${naira(r.payout)} is yours after the trip.` : `Declined. ${r.renter.name} isn’t charged anything.`);
  };
  const another = () => {
    const l = listings[0];
    const who = RENTERS[3];
    requestsStore.set([makeRequest(l, who, nextFree(l, 4, 2)), ...requestsStore.get()]);
    toast(`New request from ${who.name} for your ${l.name}.`);
  };

  return (
    <div className="mt-4 border-t border-line pt-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[15px] font-semibold">Requests to rent {pending.length > 0 && <span className="num ml-1 rounded-full bg-signal px-2 py-0.5 text-[12px] text-[#0E0F0C]">{pending.length}</span>}</h3>
        <button type="button" onClick={another} className="inline-flex min-h-11 items-center text-[13px] text-muted hover:text-ink">Get a request (demo)</button>
      </div>
      {requests.length === 0 && <p className="mt-1 text-[14px] text-muted">When someone wants your car, you’ll get a notification and see it here. You choose yes or no.</p>}
      <ul className="mt-2 space-y-2">
        {requests.map((r) => {
          const blocked = r.status === 'pending' ? clash(r) : undefined;
          const unverified = !r.renter.verified && !r.withDriver;
          const check = checks[r.id];
          return (
            <li key={r.id} className={`rounded-2xl p-4 ring-1 ${r.status === 'pending' ? 'bg-paper ring-ink/20' : 'ring-line'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-[15px] font-semibold">
                    {r.renter.name}
                    {r.renter.verified ? (
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-go"><BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> ID and licence checked</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-signal-deep"><CircleAlert className="h-3.5 w-3.5" aria-hidden="true" /> Not verified yet</span>
                    )}
                  </div>
                  <div className="text-[13px] text-muted">
                    {r.renter.trips > 0 ? (
                      <>
                        <Star className="inline h-3.5 w-3.5 fill-current align-[-2px] text-[#E9A23B]" aria-hidden="true" /> <span className="num">{r.renter.rating.toFixed(1)}</span> · {r.renter.trips} trips
                      </>
                    ) : (
                      'New to Hop'
                    )}
                    {' · '}
                    {r.carName}
                  </div>
                </div>
                <span className="num shrink-0 text-right text-[15px] font-semibold">
                  {naira(r.payout)}
                  <span className="block text-[11.5px] font-normal text-muted">you earn</span>
                </span>
              </div>
              <p className="mt-2 text-[14px]">
                <span className="font-medium">{nice(r.start)}</span>
                {r.days > 1 && <> to <span className="font-medium">{nice(dayList(r)[r.days - 1])}</span></>}
                <span className="text-muted"> · {r.days} day{r.days > 1 ? 's' : ''} · {r.withDriver ? 'with your driver' : 'self-drive'}</span>
              </p>
              <p className="mt-1 text-[14px] text-ink/75">“{r.note}”</p>

              {r.status === 'pending' && (
                <>
                  {blocked && <p className="mt-2 text-[13px] text-signal-deep">Clashes with {blocked.renter.name}’s booking, which you already accepted.</p>}
                  {!blocked && unverified && <p className="mt-2 text-[13px] text-signal-deep">Hop won’t hand over a self-drive car until their ID and licence are checked. They’ve been asked to verify.</p>}
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => answer(r, false)} className="h-12 rounded-full border border-line text-[15px] font-medium hover:border-ink/40">Decline</button>
                    <button type="button" onClick={() => answer(r, true)} disabled={!!blocked || unverified} className="hop-press h-12 rounded-full bg-ink text-[15px] font-semibold text-paper disabled:bg-ink/10 disabled:text-muted">
                      Accept
                    </button>
                  </div>
                </>
              )}
              {r.status === 'declined' && <p className="mt-2 text-[13px] text-muted">Declined</p>}
              {r.status === 'accepted' && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-go/12 px-2.5 py-1 text-[12px] font-medium text-go">
                    {check?.outcome ? (check.outcome.kind === 'clean' ? 'Returned clean' : 'Damage reported') : check?.backDone ? 'Returned · check the photos' : check?.pickupDone ? 'Out with the renter' : 'Accepted'}
                  </span>
                  <button type="button" onClick={() => setChecking(r)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[14px] font-medium hover:border-ink/40">
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    {!check?.pickupDone ? 'Handover photos' : !check.backDone ? 'Return photos' : 'Before and after'}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {checking && <CarCheckDialog open onClose={() => setChecking(null)} checkId={checking.id} carName={checking.carName} owner />}
    </div>
  );
}
