import { useEffect, useState } from 'react';
import { MapPinned, Route, ShieldCheck } from 'lucide-react';
import { navigate } from '../../lib/router';
import { Dialog, PrimaryButton } from '../Dialog';

const KEY = 'hop.tour';
const seen = () => {
  try {
    return localStorage.getItem(KEY) === 'done';
  } catch {
    return true; // storage blocked: don't nag on every visit
  }
};
const markSeen = () => {
  try {
    localStorage.setItem(KEY, 'done');
  } catch {
    /* storage blocked */
  }
};

const STEPS = [
  {
    icon: Route,
    title: 'Beat the Lagos traffic',
    text: 'Tell Hop where you’re going. It compares danfo, BRT, a ride and a rental car for your time, so you can see which way wins and when to leave.',
  },
  {
    icon: MapPinned,
    title: 'Save Home and Work',
    text: 'Save the two places you go most. After that, a trip is one tap.',
  },
  {
    icon: ShieldCheck,
    title: 'You stay in control',
    text: 'Hop only uses your location when you tap “Use my location”, and it stays on your phone. You can delete everything from Account any time.',
  },
] as const;

/** Three short cards, shown once to someone opening Plan for the first time. */
export function Tour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (seen()) return;
    const id = setTimeout(() => setOpen(true), 900);
    return () => clearTimeout(id);
  }, []);

  const close = () => {
    markSeen();
    setOpen(false);
  };
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <Dialog
      open={open}
      title={s.title}
      onClose={close}
      footer={
        <div className="flex flex-col gap-2">
          {step === 1 ? (
            <>
              <PrimaryButton
                onClick={() => {
                  close();
                  navigate('/app/account');
                }}
              >
                Set them now
              </PrimaryButton>
              <button type="button" onClick={() => setStep(step + 1)} className="min-h-11 text-[15px] font-medium text-muted hover:text-ink">
                Later
              </button>
            </>
          ) : (
            <PrimaryButton onClick={last ? close : () => setStep(step + 1)}>{last ? 'Start planning' : 'Next'}</PrimaryButton>
          )}
        </div>
      }
    >
      <div className="grid h-12 w-12 place-items-center rounded-full bg-signal/15 text-signal-deep">
        <s.icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="mt-4 text-[16px] leading-relaxed">{s.text}</p>
      <p className="mt-4 text-[13px] text-muted" aria-live="polite">
        {step + 1} of {STEPS.length}
        {!last && (
          <>
            {' · '}
            <button type="button" onClick={close} className="underline underline-offset-2">Skip</button>
          </>
        )}
      </p>
    </Dialog>
  );
}
