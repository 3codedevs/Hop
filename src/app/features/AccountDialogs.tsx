import { useState } from 'react';
import { Check, LoaderCircle, Trash2 } from 'lucide-react';
import { usePlaces } from '../api';
import { Choice, DemoNote, Dialog, Field, Group, PrimaryButton, inputClass } from '../Dialog';
import { naira } from '../format';
import {
  cardsStore,
  langStore,
  listingsStore,
  notifyStore,
  payoutStore,
  toast,
  uid,
  useCards,
  useLang,
  useNotify,
  usePayout,
  useVerification,
  verifyStore,
  type Lang,
  type Listing,
  type NotifyPrefs,
} from '../store';
import { LANGS } from '../i18n';
import { cardBrand, luhn } from './data';
import { seedRequests } from './rentRequests';

interface DialogProps {
  open: boolean;
  onClose: () => void;
}

// ---------------------------------------------------------------- ID and licence

const ID_TYPES = ['NIN', 'Driver’s licence'] as const;
const CHECKS = ['Matching your number', 'Checking your photo', 'Confirming your licence class'];

export function VerifyDialog({ open, onClose, onDone }: DialogProps & { onDone?: () => void }) {
  const v = useVerification();
  const [idType, setIdType] = useState<(typeof ID_TYPES)[number]>('Driver’s licence');
  const [num, setNum] = useState('');
  const [step, setStep] = useState(-1);
  const clean = num.replace(/\s/g, '').toUpperCase();
  const valid = idType === 'NIN' ? /^\d{11}$/.test(clean) : /^[A-Z]{3}[A-Z0-9]{8,10}$/.test(clean);

  const start = () => {
    if (!valid) return;
    setStep(0);
    // Each check takes a beat, like a real lookup would
    CHECKS.forEach((_, i) => setTimeout(() => setStep(i + 1), 800 * (i + 1)));
    setTimeout(() => {
      verifyStore.set({ status: 'verified', idType, last4: clean.slice(-4), on: new Date().toISOString() });
      toast('You’re verified. You can now drive a rented car.');
      onDone?.();
    }, 800 * CHECKS.length + 400);
  };

  const done = v.status === 'verified';
  return (
    <Dialog
      open={open}
      title={done ? 'You’re verified' : 'Verify your ID and licence'}
      onClose={onClose}
      footer={done ? <PrimaryButton tone="ink" onClick={onClose}>Done</PrimaryButton> : step < 0 ? <PrimaryButton onClick={start} disabled={!valid}>Check my details</PrimaryButton> : undefined}
    >
      {done ? (
        <div className="rounded-2xl bg-go/10 p-4 text-[15px]">
          <div className="flex items-center gap-2 font-semibold text-go"><Check className="h-4 w-4" /> Verified</div>
          <p className="mt-1 text-ink/80">{v.idType} ending {v.last4}. You can drive rented cars and list your own.</p>
          <button type="button" onClick={() => { verifyStore.set({ status: 'none' }); setStep(-1); setNum(''); }} className="mt-3 text-[13px] text-muted underline">Remove verification (demo)</button>
        </div>
      ) : step >= 0 ? (
        <ol className="space-y-3" aria-live="polite">
          {CHECKS.map((c, i) => (
            <li key={c} className="flex items-center gap-3 text-[15px]">
              {step > i ? <Check className="h-5 w-5 text-go" /> : step === i ? <LoaderCircle className="h-5 w-5 animate-spin text-muted" /> : <span className="h-5 w-5 rounded-full ring-1 ring-line" />}
              <span className={step > i ? '' : 'text-muted'}>{c}</span>
            </li>
          ))}
        </ol>
      ) : (
        <>
          <p className="text-[15px] text-ink/80">Driving a rented car needs a valid licence. It takes about a minute, and you only do it once.</p>
          <Group label="Document">
          {ID_TYPES.map((t) => <Choice key={t} selected={idType === t} onClick={() => { setIdType(t); setNum(''); }}>{t}</Choice>)}
        </Group>
          <Field
            label={idType === 'NIN' ? 'NIN (11 digits)' : 'Licence number'}
            hint={idType === 'NIN' ? 'Try 12345678901.' : 'Like ABC12345AA01, as printed on the card.'}
            error={num && !valid ? (idType === 'NIN' ? 'A NIN is 11 digits.' : 'That doesn’t look like a Nigerian licence number.') : undefined}
          >
            <input value={num} onChange={(e) => setNum(e.target.value)} inputMode={idType === 'NIN' ? 'numeric' : 'text'} autoComplete="off" className={`${inputClass} num uppercase`} placeholder={idType === 'NIN' ? '12345678901' : 'ABC12345AA01'} />
          </Field>
          <DemoNote>Demo: nothing is sent anywhere. The real check would use a licensed provider like Dojah or Smile ID against the NIMC and FRSC records.</DemoNote>
        </>
      )}
    </Dialog>
  );
}

// ---------------------------------------------------------------- payouts

const BANKS = ['Access Bank', 'First Bank', 'GTBank', 'Kuda', 'Moniepoint', 'OPay', 'UBA', 'Zenith Bank'];

export function PayoutDialog({ open, onClose }: DialogProps) {
  const current = usePayout();
  const [bank, setBank] = useState(current?.bank ?? '');
  const [account, setAccount] = useState(current?.account ?? '');
  const ok = !!bank && /^\d{10}$/.test(account);
  const save = () => {
    payoutStore.set({ bank, account, name: 'ADA OKAFOR' });
    toast('Payout account saved.');
    onClose();
  };
  return (
    <Dialog open={open} title="Payout bank account" onClose={onClose} footer={<PrimaryButton onClick={save} disabled={!ok}>Save account</PrimaryButton>}>
      <p className="text-[15px] text-ink/80">Where Hop pays what your car earns, every Friday.</p>
      <Field label="Bank">
        <select value={bank} onChange={(e) => setBank(e.target.value)} className={inputClass}>
          <option value="" disabled>Choose your bank</option>
          {BANKS.map((b) => <option key={b}>{b}</option>)}
        </select>
      </Field>
      <Field label="Account number" error={account && !/^\d{0,10}$/.test(account) ? 'Digits only.' : undefined}>
        <input value={account} onChange={(e) => setAccount(e.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="numeric" className={`${inputClass} num`} placeholder="10 digits" />
      </Field>
      {ok && (
        <div className="mt-3 flex items-center gap-2 rounded-2xl bg-go/10 px-4 py-3 text-[14px]">
          <Check className="h-4 w-4 text-go" /> Account name: <span className="font-semibold">ADA OKAFOR</span>
        </div>
      )}
      {current && (
        <button type="button" onClick={() => { payoutStore.set(null); setBank(''); setAccount(''); toast('Payout account removed.'); }} className="mt-4 inline-flex min-h-11 items-center gap-2 text-[14px] text-signal-deep">
          <Trash2 className="h-4 w-4" /> Remove {current.bank} ····{current.account.slice(-4)}
        </button>
      )}
      <DemoNote>Demo: the account name is filled in for you. The real app would confirm it with the bank before saving.</DemoNote>
    </Dialog>
  );
}

// ---------------------------------------------------------------- cards

/** Add a card; also used inside the booking flow. */
export function CardForm({ onSaved }: { onSaved: (id: string) => void }) {
  const [num, setNum] = useState('');
  const [exp, setExp] = useState('');
  const [cvv, setCvv] = useState('');
  const digits = num.replace(/\D/g, '');
  const [mm, yy] = exp.split('/').map(Number);
  const [now] = useState(() => new Date());
  const expOk = mm >= 1 && mm <= 12 && yy >= 0 && new Date(2000 + yy, mm) > now;
  const ok = luhn(digits) && expOk && /^\d{3,4}$/.test(cvv);
  const save = () => {
    const id = uid();
    cardsStore.set([...cardsStore.get(), { id, brand: cardBrand(digits), last4: digits.slice(-4), exp }]);
    setNum('');
    setExp('');
    setCvv('');
    onSaved(id);
  };
  return (
    <div>
      <Field label="Card number" hint="Demo: use the test card 4084 0840 8408 4081." error={digits.length >= 13 && !luhn(digits) ? 'Check the card number.' : undefined}>
        <input
          value={num}
          onChange={(e) => setNum(e.target.value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim())}
          inputMode="numeric"
          autoComplete="cc-number"
          className={`${inputClass} num`}
          placeholder="0000 0000 0000 0000"
        />
      </Field>
      <div className="mt-4 grid grid-cols-2 gap-3 [&>label]:mt-0">
        <Field label="Expiry" error={exp.length === 5 && !expOk ? 'This date has passed.' : undefined}>
          <input
            value={exp}
            onChange={(e) => {
              const d = e.target.value.replace(/\D/g, '').slice(0, 4);
              setExp(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
            }}
            inputMode="numeric"
            autoComplete="cc-exp"
            className={`${inputClass} num`}
            placeholder="MM/YY"
          />
        </Field>
        <Field label="CVV">
          <input value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="cc-csc" className={`${inputClass} num`} placeholder="123" />
        </Field>
      </div>
      <div className="mt-4">
        <PrimaryButton tone="ink" onClick={save} disabled={!ok}>Save card</PrimaryButton>
      </div>
    </div>
  );
}

export function CardsDialog({ open, onClose }: DialogProps) {
  const cards = useCards();
  return (
    <Dialog open={open} title="Cards for car rentals" onClose={onClose}>
      <p className="text-[15px] text-ink/80">For rental fees and refundable deposits. Bus and danfo fares stay cash or Cowry.</p>
      {cards.length > 0 && (
        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
          {cards.map((c) => (
            <li key={c.id} className="flex min-h-14 items-center justify-between gap-3 px-4">
              <span className="num text-[15px]">{c.brand} ····{c.last4} <span className="text-muted">· {c.exp}</span></span>
              <button type="button" onClick={() => cardsStore.set(cardsStore.get().filter((x) => x.id !== c.id))} aria-label={`Remove ${c.brand} ending ${c.last4}`} className="grid h-11 w-11 place-items-center rounded-full text-muted hover:text-signal-deep">
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <h3 className="mt-6 text-[15px] font-semibold">Add a card</h3>
      <div className="mt-2">
        <CardForm onSaved={() => toast('Card saved.')} />
      </div>
      <DemoNote>Demo: only the last four digits are kept, on this phone. A real payment would go through a provider like Paystack.</DemoNote>
    </Dialog>
  );
}

// ---------------------------------------------------------------- notifications

const ALERTS: { key: keyof NotifyPrefs; label: string; hint: string }[] = [
  { key: 'jams', label: 'Jams and floods on saved routes', hint: 'Before you leave, if one of your routes is blocked.' },
  { key: 'leave', label: 'When to leave', hint: 'A nudge when leaving earlier would save time.' },
  { key: 'bookings', label: 'Bookings', hint: 'Pickup reminders and receipts.' },
];

export function NotificationsDialog({ open, onClose }: DialogProps) {
  const prefs = useNotify();
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const [perm, setPerm] = useState(supported ? Notification.permission : 'denied');
  const test = async () => {
    if (!supported) return toast('This browser can’t show notifications.');
    const p = perm === 'default' ? await Notification.requestPermission() : perm;
    setPerm(p);
    if (p !== 'granted') return toast('Notifications are blocked. Allow them in your browser settings.');
    new Notification('Hop', { body: 'Third Mainland Bridge is jammed towards the Island. Leave by 06:45 or take the BRT.', icon: '/favicon.svg' });
  };
  return (
    <Dialog open={open} title="Notifications" onClose={onClose}>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        {ALERTS.map((a) => (
          <li key={a.key}>
            <label className="flex min-h-16 cursor-pointer items-center justify-between gap-4 px-4 py-3">
              <span>
                <span className="block text-[15px]">{a.label}</span>
                <span className="block text-[13px] text-muted">{a.hint}</span>
              </span>
              <input type="checkbox" role="switch" checked={prefs[a.key]} onChange={(e) => notifyStore.set({ ...prefs, [a.key]: e.target.checked })} className="h-5 w-5 shrink-0 accent-[var(--color-signal)]" />
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-5 rounded-2xl bg-surface p-4 ring-1 ring-line">
        <div className="text-[15px] font-medium">Phone notifications</div>
        <p className="mt-1 text-[13px] text-muted">
          {perm === 'granted' ? 'Allowed. Send a test to see what an alert looks like.' : perm === 'denied' ? 'Blocked in this browser’s settings.' : 'Hop needs your permission to send them.'}
        </p>
        <button type="button" onClick={() => void test()} className="mt-3 inline-flex min-h-11 items-center rounded-full bg-ink px-4 text-[14px] font-semibold text-paper">
          {perm === 'granted' ? 'Send a test alert' : 'Allow and send a test'}
        </button>
      </div>
    </Dialog>
  );
}

// ---------------------------------------------------------------- language

export function LanguageDialog({ open, onClose }: DialogProps) {
  const lang = useLang();
  return (
    <Dialog open={open} title="Language" onClose={onClose}>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line" role="radiogroup" aria-label="Language">
        {(Object.keys(LANGS) as Lang[]).map((l) => (
          <li key={l}>
            <button
              type="button"
              role="radio"
              aria-checked={lang === l}
              onClick={() => {
                langStore.set(l);
                toast(LANGS[l].saved);
              }}
              className="flex min-h-14 w-full items-center justify-between px-4 text-left text-[15px]"
            >
              <span>
                {LANGS[l].name} <span className="text-muted">· {LANGS[l].english}</span>
              </span>
              {lang === l && <Check className="h-4 w-4 text-signal-deep" />}
            </button>
          </li>
        ))}
      </ul>
      <DemoNote>Demo: the trip planner’s main screen is translated so far. The rest of the app stays in English for now.</DemoNote>
    </Dialog>
  );
}

// ---------------------------------------------------------------- list a car

const KINDS = ['Sedan', 'Hatchback', 'SUV', 'Bus'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function ListCarDialog({ open, onClose }: DialogProps) {
  const { data: places = [] } = usePlaces();
  const verified = useVerification().status === 'verified';
  const [name, setName] = useState('');
  const [year, setYear] = useState('');
  const [kind, setKind] = useState('Sedan');
  const [placeId, setPlaceId] = useState('');
  const [price, setPrice] = useState('45000');
  const [days, setDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [thisYear] = useState(() => new Date().getFullYear());
  const y = Number(year);
  const p = Number(price);
  const ok = name.trim().length >= 3 && y >= 2008 && y <= thisYear + 1 && !!placeId && p >= 8000 && p <= 150000 && days.length > 0;

  const submit = () => {
    const listing: Listing = { id: uid(), name: name.trim(), year: y, kind, placeId, pricePerDay: p, days, status: 'In review', on: new Date().toISOString() };
    listingsStore.set([listing, ...listingsStore.get()]);
    toast('Thanks. Hop will review your car within a day.');
    // Demo: requests start coming in, so the owner side can be tried straight away
    setTimeout(() => {
      seedRequests(listing);
      toast(`New request: Tolu A. wants your ${listing.name}. See it in Account.`);
    }, 3000);
    setName('');
    setYear('');
    onClose();
  };

  return (
    <Dialog open={open} title="List your car" onClose={onClose} footer={<PrimaryButton onClick={submit} disabled={!ok}>Send for review</PrimaryButton>}>
      <p className="text-[15px] text-ink/80">Earn from the days your car would sit at home. You set the price and the days.</p>
      <Field label="Make and model">
        <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Toyota Camry" />
      </Field>
      <div className="mt-4 grid grid-cols-2 gap-3 [&>label]:mt-0">
        <Field label="Year" error={year && (y < 2008 || y > thisYear + 1) ? 'Hop lists cars from 2008 on.' : undefined}>
          <input value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" className={`${inputClass} num`} placeholder="2018" />
        </Field>
        <Field label="Price a day (₦)" error={price && (p < 8000 || p > 150000) ? 'Between ₦8,000 and ₦150,000.' : undefined}>
          <input value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" className={`${inputClass} num`} />
        </Field>
      </div>
      <Group label="Type">
          {KINDS.map((k) => <Choice key={k} selected={kind === k} onClick={() => setKind(k)}>{k}</Choice>)}
        </Group>
      <Field label="Pickup area">
        <select value={placeId} onChange={(e) => setPlaceId(e.target.value)} className={inputClass}>
          <option value="" disabled>Choose the nearest area</option>
          {[...places].sort((a, b) => a.name.localeCompare(b.name)).map((pl) => <option key={pl.id} value={pl.id}>{pl.name} · {pl.area}</option>)}
        </select>
      </Field>
      <Group label="Days it’s free">
          {DAYS.map((d) => (
            <Choice key={d} selected={days.includes(d)} onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}>{d}</Choice>
          ))}
        </Group>
      {p >= 8000 && days.length > 0 && (
        <p className="mt-4 text-[14px]">
          At about 70% of those days booked, you’d earn around <span className="num font-semibold">{naira(p * days.length * 4.3 * 0.7 * 0.85)}</span> a month after Hop’s 15% fee.
        </p>
      )}
      {!verified && <p className="mt-3 text-[13px] text-signal-deep">You’ll need to verify your ID before the car goes live.</p>}
      <DemoNote>Demo: the listing is kept on this phone. Turn on Staff view in Account to approve it.</DemoNote>
    </Dialog>
  );
}
