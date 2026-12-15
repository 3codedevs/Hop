import { useState } from 'react';
import { CarFront, ChevronRight, ShieldCheck, Star, UserRound } from 'lucide-react';
import { Link } from '../../components/Link';
import { navigate } from '../../lib/router';
import { useCars } from '../api';
import { CarPhoto } from '../cars';
import { naira } from '../format';
import { ListCarDialog, VerifyDialog } from '../features/AccountDialogs';
import { useVerification } from '../store';
import { PageTitle } from '../ui';

const KINDS = ['All', 'Sedan', 'SUV', 'Hatchback', 'Bus'] as const;

export function RentScreen({ params }: { params: URLSearchParams }) {
  const { data, error, loading } = useCars();
  const withDriver = params.get('driver') === '1';
  const [kind, setKind] = useState<(typeof KINDS)[number]>('All');
  const [autoOnly, setAutoOnly] = useState(false);
  const [open, setOpen] = useState<'verify' | 'list' | null>(null);
  const verified = useVerification().status === 'verified';

  const setDriver = (on: boolean) => navigate(on ? '/app/rent?driver=1' : '/app/rent', { replace: true });
  const cars = (data?.cars ?? [])
    .filter((c) => withDriver || !c.driverOnly)
    .filter((c) => kind === 'All' || c.kind === kind)
    .filter((c) => !autoOnly || c.transmission === 'Automatic')
    .sort((a, b) => a.pricePerDay - b.pricePerDay);

  return (
    <div className="shell py-7 lg:py-10">
      <PageTitle title="Rent a car">
        {withDriver ? 'Vetted drivers who know Lagos traffic. No licence needed.' : 'Every car is verified and insured.'}
      </PageTitle>

      <div className="mt-7 grid max-w-md grid-cols-2 gap-1 rounded-full bg-ink/5 p-1" role="group" aria-label="How you want to travel">
        {[
          { on: false, label: 'Drive myself', icon: CarFront },
          { on: true, label: 'With a driver', icon: UserRound },
        ].map((o) => (
          <button
            key={o.label}
            type="button"
            aria-pressed={withDriver === o.on}
            onClick={() => setDriver(o.on)}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-[14px] ${withDriver === o.on ? 'bg-surface font-medium shadow-sm' : 'text-muted'}`}
          >
            <o.icon className="h-4 w-4" aria-hidden="true" />
            {o.label}
          </button>
        ))}
      </div>

      {!withDriver && !verified && (
        <button type="button" onClick={() => setOpen('verify')} className="mt-4 flex min-h-15 w-full max-w-md items-center gap-4 rounded-[24px] bg-surface px-5 py-3 text-left hover:bg-ink/4">
          <ShieldCheck className="h-5 w-5 shrink-0 text-go" aria-hidden="true" />
          <span className="flex-1 text-[15px]">Verify your licence to drive</span>
          <span className="text-[14px] text-muted">1 min</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink/30" aria-hidden="true" />
        </button>
      )}

      <div className="-mx-[var(--gutter)] mt-7 flex gap-1 overflow-x-auto px-[var(--gutter)] [scrollbar-width:none]" role="group" aria-label="Filter cars">
        {KINDS.map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`min-h-11 min-w-11 shrink-0 rounded-full px-3.5 text-[15px] ${kind === k ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}>
            {k}
          </button>
        ))}
        <button type="button" aria-pressed={autoOnly} onClick={() => setAutoOnly((v) => !v)} className={`min-h-11 min-w-11 shrink-0 rounded-full px-3.5 text-[15px] ${autoOnly ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}>
          Automatic
        </button>
      </div>

      {error && <p className="mt-6 text-signal-deep">{error}</p>}
      {loading && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-80 animate-pulse rounded-[22px] bg-ink/6" />)}</div>}

      <ul className="mt-5 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {cars.map((car) => (
          <li key={car.id}>
            <Link to={`/app/rent/car?id=${car.id}${withDriver ? '&driver=1' : ''}`} className="group block">
              <div className="aspect-[16/10] overflow-hidden rounded-[24px]">
                <CarPhoto car={car} className="transition-transform duration-500 group-hover:scale-[1.03]" />
              </div>
              <div className="mt-3.5 flex items-baseline justify-between gap-4 px-1">
                <h2 className="text-[17px] font-semibold tracking-[-0.01em]">
                  {car.name} <span className="num font-normal text-muted">{car.year}</span>
                </h2>
                <span className="shrink-0 text-[14px] text-muted">
                  <span className="num text-[17px] font-semibold text-ink">{naira(car.pricePerDay + (withDriver ? car.driverPerDay : 0))}</span> a day
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 px-1 text-[14px] text-muted">
                <Star className="h-3.5 w-3.5 shrink-0 fill-current text-[#E9A23B]" aria-hidden="true" />
                <span className="truncate">
                  <span className="num">{car.rating.toFixed(1)}</span> · {car.area} · {car.seats} seats · {car.transmission}
                  {car.driverOnly && ' · Driver only'}
                </span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
      {data && cars.length === 0 && <p className="mt-6 text-[15px] text-muted">No cars match those filters.</p>}

      <button type="button" onClick={() => setOpen('list')} className="mt-14 flex w-full max-w-2xl items-center gap-4 rounded-[28px] bg-surface p-6 text-left hover:bg-ink/4">
        <span className="flex-1">
          <span className="block font-serif text-[24px] leading-tight">Own a car? Earn from its idle days.</span>
          <span className="mt-1.5 block text-[15px] text-muted">You set the price and the days.</span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-ink/30" aria-hidden="true" />
      </button>

      <VerifyDialog open={open === 'verify'} onClose={() => setOpen(null)} />
      <ListCarDialog open={open === 'list'} onClose={() => setOpen(null)} />
    </div>
  );
}
