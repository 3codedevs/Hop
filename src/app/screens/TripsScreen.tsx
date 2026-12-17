import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Bookmark, Camera, ChevronRight, LoaderCircle, Navigation, Route, Ticket, Trash2, UserRound } from 'lucide-react';
import { Link } from '../../components/Link';
import { useCars, usePlaces } from '../api';
import { CarCheckDialog } from '../features/CarCheck';
import { SaveRouteDialog } from '../features/SaveRouteDialog';
import { duration, naira } from '../format';
import { planPath } from '../paths';
import { recentStore, savedCarsStore, savedRoutesStore, settleRequests, tripLogStore, useBookings, useChecks, useDriverPlan, useRecent, useSavedCars, useSavedRoutes, useTripLog, type Booking } from '../store';
import { PageTitle } from '../ui';

const TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'recent', label: 'Recent' },
  { id: 'saved', label: 'Saved' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const day = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const when = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export function TripsScreen() {
  const [tab, setTab] = useState<TabId>('upcoming');
  const [saving, setSaving] = useState(false);
  const recent = useRecent();
  const done = useTripLog();
  const bookings = useBookings().filter((b) => b.status === 'confirmed' || b.status === 'requested');
  const plan = useDriverPlan();
  const checks = useChecks();
  const [checking, setChecking] = useState<Booking | null>(null);
  // Demo owners answer within seconds; settle any that came due while you were away
  useEffect(settleRequests, []);
  const routes = useSavedRoutes();
  const savedCarIds = useSavedCars();
  const { data: places = [] } = usePlaces();
  const { data: carData } = useCars();
  const savedCars = (carData?.cars ?? []).filter((c) => savedCarIds.includes(c.id));
  const name = (id: string) => places.find((p) => p.id === id)?.name ?? '…';

  return (
    <div className="shell max-w-3xl py-7 lg:py-10">
      <PageTitle title="Your trips" />

      <div className="mt-7 grid grid-cols-3 gap-1 rounded-full bg-ink/5 p-1" role="tablist" aria-label="Trips">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-11 rounded-full text-[14px] ${tab === t.id ? 'bg-surface font-medium shadow-sm' : 'text-muted'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-7" role="tabpanel">
        {tab === 'upcoming' && plan && (
          <Link to="/app/driver" className="mb-3 flex items-center gap-4 rounded-[28px] bg-surface p-6">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-signal/15 text-signal-deep"><UserRound className="h-5 w-5" aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="caption block text-muted">Driver days{plan.paused ? ' · paused' : ''}</span>
              <span className="mt-0.5 block text-[16px] font-semibold">{name(plan.from)} to {name(plan.to)}</span>
              <span className="block text-[13px] text-muted">
                Driver on {plan.driverDays.join(', ') || 'no days'} at <span className="num">{plan.goAt}</span> · the other days Hop says when to leave
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
          </Link>
        )}
        {tab === 'upcoming' &&
          (bookings.length ? (
            <ul className="space-y-3">
              {bookings.map((b) => (
                <li key={b.id} className="rounded-[28px] bg-surface p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[19px] font-semibold tracking-[-0.01em]">{b.carName}</div>
                      <div className="num mt-0.5 text-[14px] text-muted">{b.ref}</div>
                    </div>
                    {b.status === 'requested' ? (
                      <span className="inline-flex items-center gap-1.5 text-[14px] text-muted"><LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" /> Waiting for {b.owner.split(' ')[0]}</span>
                    ) : (
                      <span className="text-[14px] font-medium text-go">Confirmed</span>
                    )}
                  </div>
                  <dl className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 text-[15px] sm:grid-cols-4">
                    <Item label="Pickup" value={day(b.start)} />
                    <Item label="Where" value={`${b.area}, from ${b.owner}`} />
                    <Item label="Length" value={`${b.days} day${b.days > 1 ? 's' : ''}${b.withDriver ? ', with driver' : ''}`} />
                    <Item label={b.status === 'requested' ? 'Held' : 'Paid'} value={naira(b.total)} />
                  </dl>
                  <p className="mt-5 text-[14px] leading-relaxed text-muted">
                    {b.status === 'requested'
                      ? `${b.owner} has 2 hours to accept. Nothing is charged unless they do.`
                      : `${b.owner} shares the exact pickup address the day before. Includes a ${naira(b.deposit)} deposit, back within 48 hours of a clean return.`}
                  </p>
                  {b.status === 'confirmed' && !b.withDriver && (
                    <button type="button" onClick={() => setChecking(b)} className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium bg-ink/6 hover:bg-ink/10">
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      {!checks[b.id]?.pickupDone ? 'Pickup photos' : !checks[b.id]?.backDone ? 'Return photos' : 'Before and after'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={Ticket} title="No bookings yet" body="Car rentals you book show up here, with pickup details and receipts.">
              <Link to="/app/rent" className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-paper">
                Rent a car
              </Link>
            </Empty>
          ))}

        {tab === 'recent' &&
          (done.length || recent.length ? (
            <>
              {done.length > 0 && (
                <>
                  <h2 className="px-1 text-[17px] font-semibold tracking-[-0.01em]">Trips you took</h2>
                  <ul className="mt-2 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
                    {done.map((d) => (
                      <li key={d.id} className="flex min-h-16 items-center justify-between gap-4 px-5 py-3">
                        <span>
                          <span className="block text-[15px] font-medium">
                            {d.fromName} <span className="font-normal text-muted">to</span> {d.toName}
                          </span>
                          <span className="block text-[13px] text-muted">
                            {when(d.on)} · {d.title} · <span className="num">{d.departAt}–{d.arriveAt}</span>
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="num block text-[15px]">{duration(d.minutes)}</span>
                          {d.savedMinutes > 0 && <span className="block text-[13px] text-go">Saved {d.savedMinutes} min</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => tripLogStore.set([])} className="mt-2 inline-flex min-h-11 items-center px-1 text-[14px] text-muted hover:text-ink">
                    Clear trips you took
                  </button>
                </>
              )}
              {recent.length > 0 && (
                <>
                  <h2 className="mt-9 px-1 text-[17px] font-semibold tracking-[-0.01em]">Searched</h2>
                  <ul className="mt-2 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
                    {recent.map((r) => (
                      <li key={`${r.from}-${r.to}`}>
                        <Link to={planPath({ ...r, prefer: 'best' })} className="flex min-h-16 items-center justify-between gap-4 px-5 py-3 hover:bg-ink/3">
                          <span>
                            <span className="block text-[15px] font-medium">
                              {name(r.from)} <span className="font-normal text-muted">to</span> {name(r.to)}
                            </span>
                            <span className="num block text-[13px] text-muted">Leaving {r.t}</span>
                          </span>
                          <ChevronRight className="h-4 w-4 text-muted" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => recentStore.set([])} className="mt-2 inline-flex min-h-11 items-center px-1 text-[14px] text-muted hover:text-ink">
                    Clear searches
                  </button>
                </>
              )}
            </>
          ) : (
            <Empty icon={Route} title="Nothing yet" body="Trips you plan, and trips you take with Start trip, are kept here.">
              <Link to="/app" className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-paper">
                Plan a trip <ArrowRight className="h-4 w-4" />
              </Link>
            </Empty>
          ))}

        {tab === 'saved' &&
          (routes.length || savedCars.length ? (
            <>
              <div className="flex items-baseline justify-between px-1">
                <h2 className="text-[17px] font-semibold tracking-[-0.01em]">Routes</h2>
                <button type="button" onClick={() => setSaving(true)} className="inline-flex min-h-11 items-center text-[14px] font-medium text-signal-deep">Save a route</button>
              </div>
              {routes.length > 0 ? (
                <ul className="mt-1 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
                  {routes.map((r) => (
                    <li key={`${r.from}-${r.to}`} className="flex items-center">
                      <Link to={planPath({ ...r, prefer: 'best' })} className="flex min-h-16 flex-1 items-center justify-between gap-4 py-3 pr-2 pl-5 hover:bg-ink/3">
                        <span>
                          <span className="block text-[15px] font-medium">
                            {name(r.from)} <span className="font-normal text-muted">to</span> {name(r.to)}
                          </span>
                          <span className="num block text-[13px] text-muted">Usually at {r.t} · tap to check now</span>
                        </span>
                        <Navigation className="h-4 w-4 text-muted" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => savedRoutesStore.set(routes.filter((x) => x !== r))}
                        aria-label={`Remove ${name(r.from)} to ${name(r.to)}`}
                        className="mr-2 grid h-11 w-11 place-items-center rounded-full text-muted hover:text-signal-deep"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-[14px] text-muted">No routes yet.</p>
              )}
              {savedCars.length > 0 && (
                <>
                  <h2 className="mt-9 px-1 text-[17px] font-semibold tracking-[-0.01em]">Cars</h2>
                  <ul className="mt-2 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
                    {savedCars.map((c) => (
                      <li key={c.id} className="flex items-center">
                        <Link to={`/app/rent/car?id=${c.id}`} className="flex min-h-16 flex-1 items-center justify-between gap-4 py-3 pr-2 pl-5 hover:bg-ink/3">
                          <span>
                            <span className="block text-[15px] font-medium">{c.name} <span className="num font-normal text-muted">{c.year}</span></span>
                            <span className="block text-[13px] text-muted">{c.area} · <span className="num">{naira(c.pricePerDay)}</span> a day</span>
                          </span>
                          <ChevronRight className="h-4 w-4 text-muted" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => savedCarsStore.set(savedCarIds.filter((x) => x !== c.id))}
                          aria-label={`Remove ${c.name}`}
                          className="mr-2 grid h-11 w-11 place-items-center rounded-full text-muted hover:text-signal-deep"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          ) : (
            <Empty icon={Bookmark} title="Save the routes you take every day" body="Tap the bookmark on any trip, or save one here. Saved cars from Rent show up here too.">
              <button type="button" onClick={() => setSaving(true)} className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-paper">
                <Bookmark className="h-4 w-4" /> Save a route
              </button>
            </Empty>
          ))}
      </div>
      <SaveRouteDialog open={saving} onClose={() => setSaving(false)} />
      {checking && <CarCheckDialog open onClose={() => setChecking(null)} checkId={checking.id} carName={checking.carName} />}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}

function Empty({ icon: Icon, title, body, children }: { icon: typeof Ticket; title: string; body: string; children: ReactNode }) {
  return (
    <div className="px-6 py-16 text-center">
      <Icon className="mx-auto h-8 w-8 text-ink/30" strokeWidth={1.5} aria-hidden="true" />
      <h2 className="mt-5 font-serif text-[28px] leading-tight font-normal">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-[15px] text-muted">{body}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">{children}</div>
    </div>
  );
}
