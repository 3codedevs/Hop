import { useState, type ReactNode } from 'react';
import { Bell, CarFront, Check, ChevronRight, CreditCard, Info, Languages, LayoutDashboard, Monitor, Moon, Plus, RotateCcw, ShieldCheck, Sun, Wallet } from 'lucide-react';
import { Link } from '../../components/Link';
import { usePlaces } from '../api';
import { CardsDialog, LanguageDialog, ListCarDialog, NotificationsDialog, PayoutDialog, VerifyDialog } from '../features/AccountDialogs';
import { AccountSignIn } from '../features/AccountSignIn';
import { OwnerRequests } from '../features/OwnerRequests';
import { PrivacyRows } from '../features/Privacy';
import { SavedPlaceRows } from '../features/SavedPlaces';
import { naira } from '../format';
import { useIdentity } from '../identity';
import { LANGS } from '../i18n';
import { resetDemo, roleStore, themeStore, toast, useBookings, useCards, useLang, useListings, useNotify, usePayout, useRole, useThemePref, useVerification, type ThemePref } from '../store';

type Open = 'verify' | 'list' | 'payout' | 'cards' | 'notify' | 'lang' | null;

const THEMES: { id: ThemePref; label: string; icon: typeof Sun }[] = [
  { id: 'system', label: 'Auto', icon: Monitor },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

export function AccountScreen() {
  const me = useIdentity();
  const admin = useRole() === 'admin';
  const theme = useThemePref();
  const { data: places = [] } = usePlaces();
  const verify = useVerification();
  const listings = useListings();
  const payout = usePayout();
  const cards = useCards();
  const notify = useNotify();
  const lang = useLang();
  const bookings = useBookings();
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const liveCars = listings.filter((l) => l.status === 'Live');
  // Demo earnings: each live car's price for the days booked so far this month (about 70%)
  const earned = liveCars.reduce((sum, l) => sum + l.pricePerDay * Math.round(l.days.length * 2 * 0.7) * 0.85, 0);
  const alerts = Object.values(notify).filter(Boolean).length;

  return (
    <div className="shell max-w-3xl py-7 lg:py-10">
      <div className="flex items-center gap-4">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-signal font-serif text-[28px] text-[#0E0F0C]">{me.initial}</span>
        <div>
          <h1 className="font-serif text-[32px] leading-tight font-normal">{me.fullName}</h1>
          <p className="text-[14px] text-muted">{me.signedIn ? me.email : 'Demo account · Yaba, Lagos · No password needed'}</p>
        </div>
      </div>

      <AccountSignIn />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className={`mt-0.5 h-5 w-5 ${verify.status === 'verified' ? 'text-go' : 'text-muted'}`} aria-hidden="true" />
            <div>
              <div className="text-[15px] font-semibold">ID and driver’s licence</div>
              <div className="text-[14px] text-muted">
                {verify.status === 'verified' ? `Verified · ${verify.idType} ending ${verify.last4}` : 'Not verified. You need this to drive a rented car or to list your own.'}
              </div>
            </div>
          </div>
          {verify.status === 'verified' ? (
            <button type="button" onClick={() => setOpen('verify')} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-go/12 px-4 text-[14px] font-medium text-go">
              <Check className="h-4 w-4" /> Verified
            </button>
          ) : (
            <button type="button" onClick={() => setOpen('verify')} className="hop-press inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4 text-[14px] font-medium hover:border-ink/40">
              Verify
            </button>
          )}
        </div>
      </Card>

      <Section title="Saved places">
        <SavedPlaceRows places={places} />
      </Section>

      {/* Any account can list a car: owners are commuters whose car sits idle */}
      <section className="mt-8">
        <h2 className="caption px-1 text-muted">Your cars</h2>
        <div className="mt-2 rounded-[20px] bg-surface p-5 ring-1 ring-line">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CarFront className="mt-0.5 h-5 w-5 text-muted" aria-hidden="true" />
              <div>
                <div className="text-[15px] font-semibold">Earn while your car sits at home</div>
                <div className="text-[14px] text-muted">Taking the BRT to work? List your car for the days you don’t need it. You set the price.</div>
              </div>
            </div>
            <button type="button" onClick={() => setOpen('list')} className="hop-press inline-flex h-12 items-center gap-2 rounded-full bg-signal px-5 text-[15px] font-semibold text-[#0E0F0C]">
              <Plus className="h-4 w-4" aria-hidden="true" /> List my car
            </button>
          </div>
          {listings.length > 0 && (
            <ul className="mt-4 divide-y divide-line border-t border-line">
              {listings.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-3 text-[15px]">
                  <span>
                    {l.name} <span className="num text-muted">{l.year}</span>
                    <span className="block text-[13px] text-muted"><span className="num">{naira(l.pricePerDay)}</span> a day · {l.days.join(', ')}</span>
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-[13px] font-medium ${l.status === 'Live' ? 'bg-go/12 text-go' : l.status === 'Declined' ? 'bg-signal/12 text-signal-deep' : 'bg-ink/6 text-muted'}`}>{l.status}</span>
                </li>
              ))}
            </ul>
          )}
          <OwnerRequests />
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
            <Stat label="Earned this month" value={naira(earned)} />
            <Stat label="Cars live" value={String(liveCars.length)} />
          </div>
        </div>
        <div className="mt-2 overflow-hidden rounded-[20px] bg-surface ring-1 ring-line">
          <Row icon={Wallet} onClick={() => setOpen('payout')}>
            Payout bank account <span className="text-muted">· {payout ? `${payout.bank} ····${payout.account.slice(-4)}` : 'Not set'}</span>
          </Row>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="caption px-1 text-muted">Appearance</h2>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-full bg-ink/5 p-1" role="group" aria-label="Theme">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={theme === t.id}
              onClick={() => themeStore.set(t.id)}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-[14px] ${theme === t.id ? 'bg-surface font-medium shadow-sm' : 'text-muted hover:text-ink'}`}
            >
              <t.icon className="h-4 w-4" aria-hidden="true" /> {t.label}
            </button>
          ))}
        </div>
      </section>

      <Section title="Settings">
        <Row icon={CreditCard} onClick={() => setOpen('cards')}>
          <span>
            <span className="block">Cards for car rentals <span className="text-muted">· {cards.length ? `${cards.length} saved` : 'None yet'}</span></span>
            <span className="block text-[13px] text-muted">Pay rental fees and refundable deposits. Bus and danfo fares stay cash or Cowry.</span>
          </span>
        </Row>
        <Row icon={Bell} onClick={() => setOpen('notify')}>Notifications <span className="text-muted">· {alerts ? `${alerts} on` : 'Off'}</span></Row>
        <Row icon={Languages} onClick={() => setOpen('lang')}>Language <span className="text-muted">· {LANGS[lang].name}</span></Row>
        <Link to="/" className="flex min-h-14 w-full items-center justify-between rounded-2xl px-4 text-[15px] hover:bg-ink/4">
          <span className="flex items-center gap-2"><Info className="h-4 w-4" aria-hidden="true" /> About Hop</span>
          <ChevronRight className="h-4 w-4 text-muted" />
        </Link>
      </Section>

      <Section title="Privacy">
        <PrivacyRows />
      </Section>

      <details className="group mt-8" open={admin}>
        <summary className="caption flex min-h-11 cursor-pointer list-none items-center justify-between px-1 text-muted [&::-webkit-details-marker]:hidden">
          <span>Demo tools</span>
          <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden="true" />
        </summary>
        {!me.signedIn && (
          <div className="mt-2 overflow-hidden rounded-[20px] bg-surface ring-1 ring-line">
            <button
              type="button"
              onClick={() => {
                resetDemo();
                toast('Demo data reset.');
              }}
              className="flex min-h-14 w-full items-center gap-2 px-4 text-left text-[15px] text-signal-deep hover:bg-ink/4"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset demo data
            </button>
          </div>
        )}
        <h2 className="caption mt-4 px-1 text-muted">Hop staff</h2>
        <label className="mt-2 flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-[20px] bg-surface px-4 ring-1 ring-line">
          <span className="flex items-center gap-2 text-[15px]">
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Staff view <span className="text-[13px] text-muted">· demo only</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={admin}
            onChange={(e) => {
              roleStore.set(e.target.checked ? 'admin' : 'commuter');
              toast(e.target.checked ? 'Staff view on.' : 'Staff view off.');
            }}
            className="h-5 w-5 accent-[var(--color-signal)]"
          />
        </label>
        {admin && (
          <>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Bookings" value={String(bookings.filter((x) => x.status === 'confirmed').length)} />
              <Stat label="Cars to review" value={String(listings.filter((l) => l.status === 'In review').length)} />
              <Stat label="Cars live" value={String(liveCars.length)} />
              <Stat label="Your ID" value={verify.status === 'verified' ? 'Verified' : 'Not yet'} />
            </div>
            <Link to="/app/admin" className="hop-press mt-3 inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-semibold text-paper">
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Open the admin dashboard
            </Link>
          </>
        )}
      </details>

      <VerifyDialog open={open === 'verify'} onClose={close} />
      <ListCarDialog open={open === 'list'} onClose={close} />
      <PayoutDialog open={open === 'payout'} onClose={close} />
      <CardsDialog open={open === 'cards'} onClose={close} />
      <NotificationsDialog open={open === 'notify'} onClose={close} />
      <LanguageDialog open={open === 'lang'} onClose={close} />
    </div>
  );
}

function Row({ icon: Icon, onClick, children }: { icon: typeof Bell; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2 text-left text-[15px] hover:bg-ink/4">
      <span className="flex items-center gap-2">
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {children}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
    </button>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <div className="mt-6 rounded-[20px] bg-surface p-5 ring-1 ring-line">{children}</div>;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="caption px-1 text-muted">{title}</h2>
      <div className="mt-2 divide-y divide-line overflow-hidden rounded-[20px] bg-surface ring-1 ring-line">{children}</div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface p-4 ring-1 ring-line">
      <div className="text-[13px] text-muted">{label}</div>
      <div className="num mt-1 text-[24px] font-light tracking-[-0.02em]">{value}</div>
    </div>
  );
}
