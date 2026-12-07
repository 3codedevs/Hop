import { useEffect, useRef, useState } from 'react';
import { Check, LoaderCircle, Send, ShieldCheck } from 'lucide-react';
import { Link } from '../../components/Link';
import type { Car } from '../cars';
import { DemoNote, Dialog, Field, PrimaryButton, inputClass } from '../Dialog';
import { naira } from '../format';
import { OWNER_REPLY_MS, bookingsStore, chatsStore, settleRequests, toast, uid, useBookings, useCards, useChats, useVerification, type ChatMessage } from '../store';
import { CardForm } from './AccountDialogs';

const iso = (d: Date) => d.toISOString().slice(0, 10);
const nice = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

// ---------------------------------------------------------------- booking

interface BookingProps {
  open: boolean;
  onClose: () => void;
  car: Car;
  days: number;
  withDriver: boolean;
  total: number;
  /** Opens the ID check, for self-drive. */
  onVerify: () => void;
}

type Step = 'details' | 'pay' | 'paying' | 'done';

export function BookingDialog({ open, onClose, car, days, withDriver, total, onVerify }: BookingProps) {
  const verified = useVerification().status === 'verified';
  const cards = useCards();
  const [tomorrow] = useState(() => iso(new Date(Date.now() + 86_400_000)));
  const [start, setStart] = useState(tomorrow);
  const [step, setStep] = useState<Step>('details');
  const [card, setCard] = useState<string | null>(null);
  const [ref, setRef] = useState('');
  const sent = useBookings().find((b) => b.ref === ref);
  const accepted = sent?.status === 'confirmed';
  const chosen = cards.find((c) => c.id === card) ?? cards[0];
  const needsId = !withDriver && !verified;
  const end = iso(new Date(new Date(`${start}T12:00:00`).getTime() + days * 86_400_000));

  const close = () => {
    onClose();
    if (step === 'done') setStep('details');
  };

  const pay = () => {
    if (!chosen) return;
    setStep('paying');
    setTimeout(() => {
      const r = `HOP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      bookingsStore.set([
        { id: uid(), ref: r, carId: car.id, carName: `${car.name} ${car.year}`, area: car.area, owner: car.owner, start, days, withDriver, total, deposit: car.deposit, card: `${chosen.brand} ····${chosen.last4}`, on: new Date().toISOString(), status: 'requested' },
        ...bookingsStore.get(),
      ]);
      setRef(r);
      setStep('done');
      // Demo: the owner says yes a few seconds later
      setTimeout(settleRequests, OWNER_REPLY_MS + 50);
    }, 1200);
  };

  const footer =
    step === 'details' ? (
      needsId ? <PrimaryButton tone="ink" onClick={onVerify}>Verify my licence first</PrimaryButton> : <PrimaryButton onClick={() => setStep('pay')} disabled={!start}>Continue to payment</PrimaryButton>
    ) : step === 'pay' ? (
      <PrimaryButton onClick={pay} disabled={!chosen}>Send request · hold {naira(total)}</PrimaryButton>
    ) : step === 'done' ? (
      <Link to="/app/trips" onClick={close} className="hop-press inline-flex h-13 w-full items-center justify-center rounded-full bg-ink text-[15px] font-semibold text-paper">See it in your trips</Link>
    ) : undefined;

  return (
    <Dialog open={open} title={step === 'done' ? (accepted ? 'Booked' : 'Request sent') : step === 'details' ? 'Book this car' : 'Pay'} onClose={close} footer={footer}>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3 ring-1 ring-line">
        <span>
          <span className="block text-[15px] font-semibold">{car.name} <span className="num font-normal text-muted">{car.year}</span></span>
          <span className="block text-[13px] text-muted">{withDriver ? 'With a driver' : 'Self-drive'} · {days} day{days > 1 ? 's' : ''} · {car.area}</span>
        </span>
        <span className="num text-[16px] font-semibold">{naira(total)}</span>
      </div>

      {step === 'details' && (
        <>
          <Field label="Pickup date" hint={`Return by ${nice(end)}, same time.`}>
            <input type="date" value={start} min={tomorrow} onChange={(e) => setStart(e.target.value)} className={`${inputClass} num`} />
          </Field>
          {needsId ? (
            <p className="mt-4 rounded-2xl bg-signal/10 px-4 py-3 text-[14px]">Self-drive needs a verified driver’s licence. It takes about a minute, then you can finish booking.</p>
          ) : (
            !withDriver && <p className="mt-4 flex items-center gap-2 text-[14px] text-go"><ShieldCheck className="h-4 w-4" /> Your licence is verified.</p>
          )}
          <p className="mt-4 text-[13px] text-muted">Includes a {naira(car.deposit)} deposit, refunded within 48 hours of a clean return. Fuel is on you.</p>
        </>
      )}

      {step === 'pay' && (
        <>
          {cards.length > 0 && (
            <fieldset className="mt-5">
              <legend className="text-[13px] font-medium">Pay with</legend>
              <div className="mt-1.5 divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
                {cards.map((c) => (
                  <label key={c.id} className="flex min-h-13 cursor-pointer items-center gap-3 px-4">
                    <input type="radio" name="card" checked={chosen?.id === c.id} onChange={() => setCard(c.id)} className="h-4 w-4 accent-[var(--color-ink)]" />
                    <span className="num text-[15px]">{c.brand} ····{c.last4}</span>
                    <span className="num ml-auto text-[13px] text-muted">{c.exp}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <h3 className="mt-5 text-[15px] font-semibold">{cards.length ? 'Or add another card' : 'Add a card'}</h3>
          <div className="mt-1">
            <CardForm onSaved={(id) => setCard(id)} />
          </div>
          <p className="mt-4 text-[13px] text-muted">{car.owner} gets your request and has 2 hours to accept. Hop only holds the money on your card, and charges it if they say yes.</p>
          <DemoNote>Demo: no money moves. The real app would hold and charge through a provider like Paystack.</DemoNote>
        </>
      )}

      {step === 'paying' && (
        <p className="mt-6 flex items-center gap-3 text-[15px]" aria-live="polite">
          <LoaderCircle className="h-5 w-5 animate-spin" /> Sending your request to {car.owner}…
        </p>
      )}

      {step === 'done' && (
        <div className={`mt-5 rounded-2xl p-4 ${accepted ? 'bg-go/10' : 'bg-ink/5'}`} aria-live="polite">
          {accepted ? (
            <div className="flex items-center gap-2 text-[15px] font-semibold text-go"><Check className="h-4 w-4" /> {car.owner} accepted your booking</div>
          ) : (
            <div className="flex items-center gap-2 text-[15px] font-semibold"><LoaderCircle className="h-4 w-4 animate-spin" /> Waiting for {car.owner} to accept</div>
          )}
          <dl className="mt-3 space-y-1.5 text-[14px]">
            <div className="flex justify-between"><dt className="text-muted">Reference</dt><dd className="num font-medium">{ref}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Pickup</dt><dd>{nice(start)} · {car.area}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Return</dt><dd>{nice(end)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">{accepted ? 'Paid' : 'Held'}</dt><dd className="num">{naira(total)} · {chosen?.brand} ····{chosen?.last4}</dd></div>
          </dl>
          <p className="mt-3 text-[13px] text-muted">
            {accepted ? `${car.owner} shares the exact pickup address the day before. At pickup, you both photograph the car from every side in Trips.` : 'If they say no, or don’t answer in 2 hours, the hold is released and nothing is charged.'}
          </p>
        </div>
      )}
    </Dialog>
  );
}

// ---------------------------------------------------------------- messages

const QUICK = ['Is it free this weekend?', 'Can I pick up early?', 'Is fuel full when I collect?'];

/** The owner's demo replies: short, friendly, and always nudging payment onto Hop. */
function reply(text: string, car: Car) {
  const t = text.toLowerCase();
  const first = car.owner.split(' ')[0];
  if (/weekend|free|available|tomorrow|date|day/.test(t)) return `Hi Ada, ${first} here. Yes, it’s free. Book on Hop and I’ll confirm straight away.`;
  if (/early|time|pick ?up|collect|late/.test(t)) return 'Early pickup is fine from 7am. Just add a note when you book.';
  if (/fuel|petrol|tank/.test(t)) return 'Yes, full tank when you collect. Please bring it back full.';
  if (/price|discount|cheaper|reduce|last/.test(t)) return 'The price is what’s on Hop, but 3 days or more gets a lower daily rate.';
  if (/driver|chauffeur/.test(t)) return 'My driver knows Lagos well. You can pick “With a driver” when you book.';
  return `Thanks for asking. ${first} usually replies within the hour, but I’m around now. What do you need?`;
}

export function MessageDialog({ open, onClose, car }: { open: boolean; onClose: () => void; car: Car }) {
  const chats = useChats();
  const thread = chats[car.id] ?? [];
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [thread.length, typing, open]);

  const add = (m: ChatMessage) => {
    const all = chatsStore.get();
    chatsStore.set({ ...all, [car.id]: [...(all[car.id] ?? []), m] });
  };
  const send = (body: string) => {
    const msg = body.trim();
    if (!msg) return;
    add({ from: 'me', text: msg, at: new Date().toISOString() });
    setText('');
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      add({ from: 'owner', text: reply(msg, car), at: new Date().toISOString() });
      toast(`${car.owner} replied.`);
    }, 1400);
  };

  return (
    <Dialog
      open={open}
      title={`Message ${car.owner}`}
      onClose={onClose}
      footer={
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
          className="flex gap-2"
        >
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Write a message" aria-label="Message" className={inputClass} />
          <button type="submit" disabled={!text.trim()} aria-label="Send" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-signal text-[#0E0F0C] disabled:opacity-40">
            <Send className="h-5 w-5" />
          </button>
        </form>
      }
    >
      <p className="text-[13px] text-muted">About the {car.name}. Keep payments on Hop so you’re covered by the insurance and deposit protection.</p>
      <div className="mt-4 space-y-2" aria-live="polite">
        {thread.map((m, i) => (
          <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : ''}`}>
            <p className={`max-w-[80%] rounded-[18px] px-4 py-2.5 text-[15px] ${m.from === 'me' ? 'rounded-br-md bg-ink text-paper' : 'rounded-bl-md bg-surface ring-1 ring-line'}`}>{m.text}</p>
          </div>
        ))}
        {typing && <p className="text-[13px] text-muted">{car.owner} is typing…</p>}
        <div ref={endRef} />
      </div>
      {thread.length === 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button key={q} type="button" onClick={() => send(q)} className="min-h-11 rounded-full border border-line bg-surface px-4 text-[14px] hover:border-ink/40">{q}</button>
          ))}
        </div>
      )}
      <DemoNote>Demo: the owner’s replies are automatic.</DemoNote>
    </Dialog>
  );
}
