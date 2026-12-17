import { useState, type ReactNode } from 'react';
import { BadgeCheck, Bell, CarFront, ChevronRight, CreditCard, Info, Languages, LayoutDashboard, Monitor, Moon, Plus, RotateCcw, ShieldCheck, Sun, Wallet } from 'lucide-react';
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
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-signal font-serif text-[28px] text-[#0E0F0C]">{me.initial}</span>
        <div>
          <h1 className="font-serif text-[32px] leading-tight font-normal">{me.fullName}</h1>
          <p className="text-[14px] text-muted">{me.signedIn ? me.email : 'Demo account'}</p>
        </div>
      </div>

      <AccountSignIn />

      <div className="mt-3 overflow-hidden rounded-[24px] bg-surface">
        <Row icon={ShieldCheck} onClick={() => setOpen('verify')} value={verify.status === 'verified' ? <span className="inline-flex items-center gap-1 text-go"><BadgeCheck className="h-4 w-4" aria-hidden="true" /> Verified</span> : 'Not verified'}>
          ID and licence
        </Row>
      </div>

      <Section title="Saved places">
        <SavedPlaceRows places={places} />
      </Section>

      {/* Any account can list a car: owners are commuters whose car sits idle */}
      <Section title="Your cars" note={listings.length ? undefined : 'Earn while your car sits at home. You set the price and the days.'}>
        {listings.map((l) => (
          <div key={l.id} className="flex min-h-16 items-center justify-between gap-3 px-5 py-3 text-[16px]">
            <span>
              {l.name} <span className="num text-muted">{l.year}</span>
              <span className="block text-[14px] text-muted"><span className="num">{naira(l.pricePerDay)}</span> a day · {l.days.join(', ')}</span>
            </span>
            <span className={`text-[14px] font-medium ${l.status === 'Live' ? 'text-go' : l.status === 'Declined' ? 'text-signal-deep' : 'text-muted'}`}>{l.status}</span>
          </div>
        ))}
        <Row icon={Plus} onClick={() => setOpen('list')}>List my car</Row>
        {listings.length > 0 && (
          <div className="flex min-h-15 items-center justify-between gap-3 px-5 text-[16px]">
            <span className="flex items-center gap-4"><CarFront className="h-5 w-5 text-muted" aria-hidden="true" /> Earned this month</span>
            <span className="num">{naira(earned)}</span>
          </div>
        )}
        <Row icon={Wallet} onClick={() => setOpen('payout')} value={payout ? `${payout.bank} ····${payout.account.slice(-4)}` : 'Not set'}>Payout account</Row>
      </Section>
      <OwnerRequests />

      <section className="mt-10">
        <h2 className="px-1 text-[17px] font-semibold tracking-[-0.01em]">Appearance</h2>
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-ink/5 p-1" role="group" aria-label="Theme">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={theme === t.id}
              onClick={() => themeStore.set(t.id)}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-[15px] ${theme === t.id ? 'bg-surface font-medium shadow-sm' : 'text-muted hover:text-ink'}`}
            >
              <t.icon className="h-4 w-4" aria-hidden="true" /> {t.label}
            </button>
          ))}
        </div>
      </section>

      <Section title="Settings">
        <Row icon={CreditCard} onClick={() => setOpen('cards')} value={cards.length ? `${cards.length} saved` : 'None'}>Cards for rentals</Row>
        <Row icon={Bell} onClick={() => setOpen('notify')} value={alerts ? `${alerts} on` : 'Off'}>Notifications</Row>
        <Row icon={Languages} onClick={() => setOpen('lang')} value={LANGS[lang].name}>Language</Row>
        <Link to="/" className="flex min-h-15 w-full items-center justify-between px-5 text-[16px] hover:bg-ink/3">
          <span className="flex items-center gap-4"><Info className="h-5 w-5 text-muted" aria-hidden="true" /> About Hop</span>
          <ChevronRight className="h-4 w-4 text-ink/30" aria-hidden="true" />
        </Link>
      </Section>

      <Section title="Privacy">
        <PrivacyRows />
      </Section>

      <details className="group mt-10" open={admin}>
        <summary className="caption flex min-h-11 cursor-pointer list-none items-center justify-between px-1 text-muted [&::-webkit-details-marker]:hidden">
          <span>Demo tools</span>
          <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden="true" />
        </summary>
        {!me.signedIn && (
          <div className="mt-2 overflow-hidden rounded-[20px] bg-surface">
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
        <label className="mt-2 flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-[20px] bg-surface px-4">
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
            className="hop-switch"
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

function Row({ icon: Icon, onClick, value, children }: { icon: typeof Bell; onClick: () => void; value?: ReactNode; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-15 w-full items-center gap-4 px-5 py-2 text-left text-[16px] hover:bg-ink/3">
      <Icon className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
      <span className="flex-1">{children}</span>
      {value && <span className="max-w-[45%] truncate text-right text-[15px] text-muted">{value}</span>}
      <ChevronRight className="h-4 w-4 shrink-0 text-ink/30" aria-hidden="true" />
    </button>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="px-1 text-[17px] font-semibold tracking-[-0.01em]">{title}</h2>
      <div className="mt-3 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">{children}</div>
      {note && <p className="mt-2.5 px-1 text-[14px] text-muted">{note}</p>}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface p-4">
      <div className="text-[13px] text-muted">{label}</div>
      <div className="num mt-1 text-[24px] font-light tracking-[-0.02em]">{value}</div>
    </div>
  );
}
