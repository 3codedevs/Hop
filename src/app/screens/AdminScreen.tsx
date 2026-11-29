import type { ReactNode } from 'react';
import { Check, ChevronLeft, X } from 'lucide-react';
import { Link } from '../../components/Link';
import { usePlaces } from '../api';
import { REPORT_KINDS } from '../features/data';
import { naira } from '../format';
import { bookingsStore, listingsStore, reportsStore, toast, useBookings, useListings, useReports, useRole, useVerification } from '../store';
import { PageTitle } from '../ui';

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

/** Staff tools over the demo's own data: approve cars, refund bookings, read reports. */
export function AdminScreen() {
  const admin = useRole() === 'admin';
  const listings = useListings();
  const bookings = useBookings();
  const reports = useReports();
  const verify = useVerification();
  const { data: places = [] } = usePlaces();
  const name = (id: string) => places.find((p) => p.id === id)?.name ?? id;

  if (!admin) {
    return (
      <div className="shell max-w-3xl py-10">
        <PageTitle title="Staff only">Turn on Staff view at the bottom of Account to open the dashboard.</PageTitle>
        <Link to="/app/account" className="mt-4 inline-flex min-h-11 items-center font-medium text-signal-deep">Go to Account</Link>
      </div>
    );
  }

  const live = bookings.filter((b) => b.status === 'confirmed');
  const revenue = live.reduce((s, b) => s + b.total - b.deposit, 0);
  const review = listings.filter((l) => l.status === 'In review');
  const setListing = (id: string, status: 'Live' | 'Declined') => {
    listingsStore.set(listingsStore.get().map((l) => (l.id === id ? { ...l, status } : l)));
    toast(status === 'Live' ? 'Listing approved. It’s live.' : 'Listing declined.');
  };

  return (
    <div className="shell max-w-4xl py-7 lg:py-10">
      <Link to="/app/account" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full pr-3 pl-1 text-[14px] text-muted hover:text-ink">
        <ChevronLeft className="h-4 w-4" /> Account
      </Link>
      <PageTitle kicker="Hop staff" title="Dashboard">Everything here comes from this demo: bookings, listings and reports made on this device.</PageTitle>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Bookings" value={String(live.length)} />
        <Stat label="Revenue, before deposits" value={naira(revenue)} />
        <Stat label="Cars to review" value={String(review.length)} />
        <Stat label="Traffic reports" value={String(reports.length)} />
      </div>

      <Section title="Cars waiting for review" empty="No cars waiting. List one from Account to try it." count={review.length}>
        {review.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <span>
              <span className="block text-[15px] font-medium">{l.name} <span className="num font-normal text-muted">{l.year}</span></span>
              <span className="block text-[13px] text-muted">
                {l.kind} · {name(l.placeId)} · <span className="num">{naira(l.pricePerDay)}</span> a day · {l.days.join(', ')} · {ago(l.on)}
              </span>
              <span className={`mt-1 inline-block text-[12px] ${verify.status === 'verified' ? 'text-go' : 'text-signal-deep'}`}>
                Owner ID {verify.status === 'verified' ? 'verified' : 'not verified yet'}
              </span>
            </span>
            <span className="flex gap-2">
              <button type="button" onClick={() => setListing(l.id, 'Declined')} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[14px] ring-1 ring-line hover:ring-ink/40">
                <X className="h-4 w-4" /> Decline
              </button>
              <button type="button" onClick={() => setListing(l.id, 'Live')} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-semibold text-paper">
                <Check className="h-4 w-4" /> Approve
              </button>
            </span>
          </li>
        ))}
      </Section>

      <Section title="Bookings" empty="No bookings yet. Book a car from Rent to see it here." count={bookings.length}>
        {bookings.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <span>
              <span className="block text-[15px] font-medium">{b.carName} <span className="num font-normal text-muted">· {b.ref}</span></span>
              <span className="block text-[13px] text-muted">
                Ada Okafor · from {b.start} · {b.days} day{b.days > 1 ? 's' : ''}{b.withDriver ? ' · with driver' : ''} · <span className="num">{naira(b.total)}</span>
              </span>
            </span>
            {b.status === 'confirmed' ? (
              <button
                type="button"
                onClick={() => {
                  bookingsStore.set(bookingsStore.get().map((x) => (x.id === b.id ? { ...x, status: 'cancelled' } : x)));
                  toast(`Refunded ${naira(b.total)} to ${b.card}.`);
                }}
                className="inline-flex min-h-11 items-center rounded-full px-4 text-[14px] ring-1 ring-line hover:ring-ink/40"
              >
                Cancel and refund
              </button>
            ) : (
              <span className="text-[13px] text-muted">Cancelled, refunded</span>
            )}
          </li>
        ))}
      </Section>

      <Section title="Traffic reports" empty="No reports yet. Report a jam from the Live map or a trip." count={reports.length}>
        {reports.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <span>
              <span className="block text-[15px]">
                {REPORT_KINDS.find((k) => k.id === r.kind)?.label} near <span className="font-medium">{name(r.placeId)}</span>
              </span>
              <span className="block text-[13px] text-muted">{r.note ? `“${r.note}” · ` : ''}{ago(r.on)}</span>
            </span>
            <button type="button" onClick={() => reportsStore.set(reportsStore.get().filter((x) => x.id !== r.id))} className="inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[14px] ring-1 ring-line hover:ring-ink/40">
              Resolve
            </button>
          </li>
        ))}
      </Section>
    </div>
  );
}

function Section({ title, empty, count, children }: { title: string; empty: string; count: number; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="caption px-1 text-muted">{title}</h2>
      {count ? (
        <ul className="mt-2 divide-y divide-line overflow-hidden rounded-[20px] bg-surface ring-1 ring-line">{children}</ul>
      ) : (
        <p className="mt-2 rounded-[20px] border border-dashed border-ink/20 px-5 py-6 text-[14px] text-muted">{empty}</p>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface p-4 ring-1 ring-line">
      <div className="text-[12px] text-muted">{label}</div>
      <div className="num mt-1 text-[24px] font-light tracking-[-0.02em]">{value}</div>
    </div>
  );
}
