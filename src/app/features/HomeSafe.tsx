import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BellOff, Check, HeartHandshake, MessageSquareText, Pause, Phone, Play, Share2, ShieldCheck } from 'lucide-react';
import { EASE } from '../../lib/ui';
import { Choice, DemoNote, Dialog, Field, Group, inputClass, PrimaryButton } from '../Dialog';
import { safeContactStore, toast, useSafeContact, type SafeContact } from '../store';
import { alertText, BUFFERS, clearText, EMERGENCY, firstName, WAITS, type SafeCheck } from './homeSafeCheck';

// ---------------------------------------------------------------- setup

interface SetupProps {
  open: boolean;
  onClose: () => void;
  /** Expected arrival, in trip minutes. */
  arriveAt: number;
  clock: (m: number) => string;
  onStart: (c: { contact: SafeContact; homeBy: number; buffer: number; waitMin: number }) => void;
}

export function HomeSafeDialog({ open, onClose, arriveAt, clock, onStart }: SetupProps) {
  const saved = useSafeContact();
  const [myName, setMyName] = useState(saved?.myName ?? '');
  const [name, setName] = useState(saved?.name ?? '');
  const [phone, setPhone] = useState(saved?.phone ?? '');
  const [buffer, setBuffer] = useState<number>(BUFFERS[1]);
  const [waitMin, setWait] = useState<number>(WAITS[1]);
  const [tried, setTried] = useState(false);

  const digits = phone.replace(/\D/g, '');
  const errors = {
    myName: myName.trim() ? undefined : 'Add your name so your contact knows who the message is about.',
    name: name.trim() ? undefined : 'Add who Hop should tell.',
    phone: digits.length >= 10 && digits.length <= 14 ? undefined : 'Add a phone number, like 0803 123 4567.',
  };
  const ok = !errors.myName && !errors.name && !errors.phone;

  const start = () => {
    setTried(true);
    if (!ok) return;
    const contact = { myName: myName.trim(), name: name.trim(), phone: phone.trim() };
    safeContactStore.set(contact);
    onStart({ contact, homeBy: Math.ceil(arriveAt + buffer), buffer, waitMin });
    onClose();
  };

  return (
    <Dialog open={open} title="Home-safe check" onClose={onClose} footer={<PrimaryButton onClick={start}>Turn on home-safe check</PrimaryButton>}>
      <p className="text-[15px] leading-relaxed">
        Tap <span className="font-semibold">I’m home</span> when you get in. If you haven’t by the time you set, Hop asks you first. Your contact only hears from Hop if you don’t answer.
      </p>

      <Field label="Your name" error={tried ? errors.myName : undefined}>
        <input className={inputClass} value={myName} onChange={(e) => setMyName(e.target.value)} autoComplete="given-name" placeholder="Tolu" />
      </Field>
      <Field label="Who should Hop tell?" error={tried ? errors.name : undefined}>
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" placeholder="Mum" />
      </Field>
      <Field label="Their phone number" error={tried ? errors.phone : undefined}>
        <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="off" placeholder="0803 123 4567" />
      </Field>

      <Group label={`I’ll be home by (you arrive about ${clock(arriveAt)})`}>
        {BUFFERS.map((b) => (
          <Choice key={b} selected={buffer === b} onClick={() => setBuffer(b)}>
            <span className="num">{clock(arriveAt + b)}</span>
          </Choice>
        ))}
      </Group>
      <Group label="If I don’t answer Hop, tell them after">
        {WAITS.map((w) => (
          <Choice key={w} selected={waitMin === w} onClick={() => setWait(w)}>
            {w} min
          </Choice>
        ))}
      </Group>

      <DemoNote>
        Home-safe check helps your contact know you got home. It is not an emergency service. In danger, call 112 or 767. Your contact is saved on this phone only. In this demo, Hop shows the message on screen instead of sending it.
      </DemoNote>
    </Dialog>
  );
}

// ---------------------------------------------------------------- on the trip

interface CardProps {
  check: SafeCheck;
  now: number;
  clock: (m: number) => string;
  onHome: () => void;
  onPause: () => void;
  onResume: () => void;
  onOff: () => void;
  onSnooze: () => void;
  onClear: () => void;
}

export function HomeSafeCard({ check, now, clock, onHome, onPause, onResume, onOff, onSnooze, onClear }: CardProps) {
  const reduce = useReducedMotion();
  const who = firstName(check.contact.name);
  const s = check.status;
  const small = 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium bg-ink/6 hover:bg-ink/10';
  const home = (
    <button type="button" onClick={onHome} className="hop-press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-go px-5 text-[15px] font-semibold text-white">
      <Check className="h-4 w-4" aria-hidden="true" /> I’m home
    </button>
  );

  return (
    <motion.section
      layout
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
      aria-label="Home-safe check"
      role={s === 'asking' ? 'alert' : undefined}
      className={`mt-3 rounded-[28px] bg-surface p-6 ${s === 'asking' ? 'ring-2 ring-signal' : ''}`}
    >
      <div className="flex items-center gap-2 text-[13px] font-semibold text-muted">
        <ShieldCheck className="h-4 w-4 text-go" aria-hidden="true" /> Home-safe check
        {s === 'paused' && <span className="rounded-full bg-ink/8 px-2 py-0.5 text-[13px] font-medium">Paused</span>}
      </div>

      {s === 'watching' && (
        <>
          <p className="mt-2 text-[15px] leading-snug">
            Tap <span className="font-semibold">I’m home</span> by <span className="num font-semibold">{clock(check.homeBy)}</span>. If you don’t, Hop asks you first, then tells {who} after {check.waitMin} min.
            {check.moved && ' Your trip is running late, so Hop moved this time back.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {home}
            <button type="button" onClick={onPause} className={small}>
              <Pause className="h-4 w-4" aria-hidden="true" /> Pause
            </button>
            <button type="button" onClick={onOff} className={small}>
              <BellOff className="h-4 w-4" aria-hidden="true" /> Turn off
            </button>
          </div>
        </>
      )}

      {s === 'paused' && (
        <>
          <p className="mt-2 text-[15px] leading-snug">Hop won’t tell {who} anything while it’s paused.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {home}
            <button type="button" onClick={onResume} className={small}>
              <Play className="h-4 w-4" aria-hidden="true" /> Resume
            </button>
            <button type="button" onClick={onOff} className={small}>
              <BellOff className="h-4 w-4" aria-hidden="true" /> Turn off
            </button>
          </div>
        </>
      )}

      {s === 'asking' && (
        <>
          <p className="mt-2 font-serif text-[22px] leading-tight">Did you get home OK?</p>
          <p className="mt-1 text-[14px] leading-snug text-muted">
            It’s past {clock(check.homeBy)}. If you don’t answer by <span className="num">{clock(check.homeBy + check.waitMin)}</span>, Hop will let {who} know.
            {now < check.homeBy + check.waitMin && <span className="num"> {Math.max(1, Math.ceil(check.homeBy + check.waitMin - now))} min left.</span>}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {home}
            <button type="button" onClick={onSnooze} className={small}>
              Give me 15 more min
            </button>
          </div>
        </>
      )}

      {s === 'alerted' && (
        <>
          <p className="mt-2 text-[15px] leading-snug">
            You didn’t answer, so Hop sent {who} this message at <span className="num">{clock(check.homeBy + check.waitMin)}</span>:
          </p>
          <Message to={`${check.contact.name} · ${check.contact.phone}`} text={alertText(check, clock)} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={onClear} className="hop-press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-go px-5 text-[15px] font-semibold text-white">
              <HeartHandshake className="h-4 w-4" aria-hidden="true" /> I’m fine, tell {who}
            </button>
            <a href={`tel:${check.contact.phone.replace(/[^\d+]/g, '')}`} className={small}>
              <Phone className="h-4 w-4" aria-hidden="true" /> Call {who}
            </a>
          </div>
        </>
      )}

      {s === 'home' && <p className="mt-2 text-[15px] leading-snug">Glad you’re home. Hop won’t message {who}.</p>}

      {s === 'cleared' && (
        <>
          <p className="mt-2 text-[15px] leading-snug">Hop let {who} know you’re fine:</p>
          <Message to={`${check.contact.name} · ${check.contact.phone}`} text={clearText(check)} />
        </>
      )}
    </motion.section>
  );
}

function Message({ to, text }: { to: string; text: string }) {
  return (
    <figure className="mt-3 rounded-2xl bg-ink/5 p-4">
      <figcaption className="flex items-center justify-between gap-2 text-[13px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" /> SMS to {to}
        </span>
        <span className="rounded-full bg-ink/8 px-2 py-0.5 font-medium">Simulated for demo</span>
      </figcaption>
      <p className="mt-2 text-[14px] leading-snug">{text}</p>
    </figure>
  );
}

// ---------------------------------------------------------------- always on the trip screen

interface BarProps {
  check: SafeCheck | null;
  onSetUp: () => void;
  share: { from: string; to: string; arrive: string; near?: string };
}

/** Share my trip, the home-safe check and the emergency numbers, one tap each. */
export function SafetyBar({ check, onSetUp, share }: BarProps) {
  const pill = 'flex min-h-15 w-full items-center gap-4 px-5 text-left text-[16px] hover:bg-ink/3';

  const shareTrip = async () => {
    const url = window.location.href;
    const text = `I’m on my way from ${share.from} to ${share.to} with Hop. I should arrive about ${share.arrive}.${share.near ? ` Right now I’m near ${share.near}.` : ''}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'My trip on Hop', text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast('Trip details copied. Paste them to anyone you like.');
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') toast('Couldn’t share just now. Try again.');
    }
  };

  return (
    <div className="mt-9">
      <h2 className="px-1 text-[17px] font-semibold tracking-[-0.01em]">Safety</h2>
      <div className="mt-3 divide-y divide-line overflow-hidden rounded-[24px] bg-surface">
        <button type="button" onClick={() => void shareTrip()} className={pill}>
          <Share2 className="h-5 w-5 text-muted" aria-hidden="true" /> Share my trip
        </button>
        {!check && (
          <button type="button" onClick={onSetUp} className={pill}>
            <ShieldCheck className="h-5 w-5 text-go" aria-hidden="true" /> Home-safe check
          </button>
        )}
        {EMERGENCY.map((e) => (
          <a key={e.number} href={`tel:${e.number}`} className={pill} aria-label={`Call ${e.number}, ${e.label}`}>
            <Phone className="h-5 w-5 text-[#C4373C]" aria-hidden="true" /> <span className="flex-1">{e.label}</span> <span className="num text-muted">{e.number}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
