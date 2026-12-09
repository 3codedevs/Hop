import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowRight, Bus, CalendarDays, Car, Megaphone, Navigation, Route, User } from 'lucide-react';
import { RevealWords } from './motion/TextFx';
import { EASE, srcSet } from '../lib/ui';
import { Kicker } from './Kicker';

const STEPS = [
  {
    title: 'Ask the way you would ask a friend',
    body: 'Type “Yaba to Lekki by 8am, cheapest” or list four stops for your day. Hop turns a messy sentence into a route.',
  },
  {
    title: 'See every option, ranked',
    body: 'Cost and time sit side by side. Danfo fares appear as honest ranges, and every estimate is labelled as one.',
  },
  {
    title: 'Rent a car when that wins',
    body: 'When a day of errands makes ride-hailing cost more than a car, Hop surfaces a verified self-drive rental.',
  },
];

function Step({ step, index, active, onActive }: { step: (typeof STEPS)[number]; index: number; active: boolean; onActive: (i: number) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  const inView = useInView(ref, { amount: 0.6, margin: '-20% 0px -20% 0px' });
  useEffect(() => {
    if (inView) onActive(index);
  }, [inView, index, onActive]);

  return (
    <li ref={ref} className="lg:flex lg:min-h-[52vh] lg:items-center">
      {/* Phones: every step is a full card with its own screen. Desktop: steps light up beside the sticky phone. */}
      <div
        className={`w-full rounded-[22px] bg-surface p-6 shadow-[0_1px_2px_rgb(14_15_12/0.04),0_24px_48px_-32px_rgb(14_15_12/0.3)] transition-all duration-500 sm:p-8 lg:bg-transparent lg:shadow-none ${
          active ? 'lg:bg-surface lg:shadow-[0_1px_2px_rgb(14_15_12/0.04),0_24px_48px_-32px_rgb(14_15_12/0.3)]' : 'lg:opacity-40 lg:hover:opacity-70'
        }`}
      >
        <button type="button" onClick={() => onActive(index)} className="w-full text-left">
          <h3 className="font-serif text-[clamp(1.6rem,2.4vw,2.25rem)] leading-tight font-normal tracking-[-0.015em]">{step.title}</h3>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{step.body}</p>
        </button>
        <div className="mt-6 rounded-2xl border border-line bg-paper/60 p-5 lg:hidden" aria-hidden="true">
          <Screen step={index} />
        </div>
      </div>
    </li>
  );
}

function Screen({ step }: { step: number }) {
  if (step === 0)
    return (
      <div className="space-y-3">
        <div className="text-[20px] font-semibold tracking-[-0.01em]">Where to?</div>
        <div className="flex items-center gap-3 rounded-xl bg-paper px-3.5 py-3 text-[14px]">
          <span className="h-2 w-2 rounded-full bg-ink" /> Yaba
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-signal px-3.5 py-3 text-[14px]">
          <span className="h-2 w-2 rounded-sm bg-signal" /> Lekki Phase 1
        </div>
        <div className="flex gap-2 pt-1">
          <span className="rounded-full border border-line px-2.5 py-1 text-[11px]">By 8:00</span>
          <span className="rounded-full border border-ink bg-ink px-2.5 py-1 text-[11px] text-paper">Cheapest</span>
        </div>
        <div className="pt-6">
          <div className="flex h-11 items-center justify-center rounded-xl bg-signal text-[14px] font-semibold">Find the best way</div>
        </div>
      </div>
    );
  if (step === 1)
    return (
      <div>
        <div className="flex items-baseline justify-between">
          <div className="text-[20px] font-semibold tracking-[-0.01em]">3 ways</div>
          <span className="caption text-muted">08:00</span>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {[
            { icon: Bus, name: 'BRT, then danfo', cost: '₦900–1,350', t: '1h 44m', top: true },
            { icon: Navigation, name: 'Ride-hail', cost: '~₦12,900', t: '1h 44m' },
            { icon: Car, name: 'Self-drive, for the day', cost: '₦48,000', t: '1h 38m' },
          ].map((r) => (
            <li key={r.name} className="flex items-center justify-between py-3">
              <span className="flex items-center gap-2.5 text-[13px]">
                <r.icon className="h-4 w-4 text-muted" />
                {r.name}
                {r.top && <span className="h-1.5 w-1.5 rounded-full bg-signal" />}
              </span>
              <span className="text-right">
                <span className="num block text-[12px]">{r.cost}</span>
                <span className="num block text-[11px] text-muted">{r.t}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3 rounded-xl bg-go/10 px-3 py-2.5 text-[12px] text-go">About ₦11,700 less than a ride, and just as fast</div>
      </div>
    );
  return (
    <div>
      <div className="text-[20px] font-semibold tracking-[-0.01em]">Your day: 6 trips</div>
      <div className="mt-3 overflow-hidden rounded-xl">
        <img src="/img/car-accent-2016.jpg" srcSet={srcSet('/img/car-accent-2016.jpg')} sizes="320px" alt="" loading="lazy" decoding="async" className="h-28 w-full object-cover" />
      </div>
      <div className="mt-3 flex items-center justify-between text-[13px]">
        <span className="flex items-center gap-2">
          <Car className="h-4 w-4 text-muted" />
          Accent, with fuel and parking
        </span>
        <span className="num">₦57,500</span>
      </div>
      <div className="mt-2 flex items-center justify-between text-[13px] text-muted">
        <span className="flex items-center gap-2">
          <Navigation className="h-4 w-4" />6 ride-hails
        </span>
        <span className="num line-through">₦64,300</span>
      </div>
      <div className="mt-4 flex h-11 items-center justify-center gap-1.5 rounded-xl bg-ink text-[14px] font-semibold text-paper">
        Book for today <ArrowRight className="h-4 w-4" />
      </div>
    </div>
  );
}

// The phone keeps real proportions (300 x 620) and shrinks as a whole on short screens.
const PHONE_H = 620;
const NAV_H = 64;

function usePhoneFit() {
  const get = () => {
    const vh = typeof window === 'undefined' ? 900 : window.innerHeight;
    const scale = Math.min(1, (vh - NAV_H - 40) / PHONE_H);
    const top = Math.max(NAV_H + 20, NAV_H + (vh - NAV_H - PHONE_H * scale) / 2);
    return { scale, top };
  };
  const [fit, setFit] = useState(get);
  useEffect(() => {
    const on = () => setFit(get());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return fit;
}

export function StickyJourney() {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const fit = usePhoneFit();

  return (
    <section id="how" className="py-20 md:py-36">
      <div className="shell">
        <div className="max-w-3xl">
          <Kicker>How it works</Kicker>
          <h2 className="mt-5 font-serif text-[clamp(2.5rem,5vw,4.5rem)] leading-[1.02] font-normal tracking-[-0.02em]">
            <RevealWords text="From a guess to *one clear decision.*" />
          </h2>
        </div>

        <div className="mt-10 grid gap-10 lg:mt-8 lg:grid-cols-12">
          <div className="relative lg:col-span-7">
            <span aria-hidden="true" className="absolute top-0 bottom-0 left-0 hidden w-px bg-line lg:block">
              <motion.span
                className="absolute inset-x-0 top-0 bg-signal"
                animate={{ height: `${((active + 1) / STEPS.length) * 100}%` }}
                transition={{ duration: 0.6, ease: EASE }}
              />
            </span>
            <ol className="space-y-4 lg:space-y-0 lg:pl-8">
              {STEPS.map((s, i) => (
                <Step key={s.title} step={s} index={i} active={i === active} onActive={setActive} />
              ))}
            </ol>
          </div>

          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky" style={{ top: fit.top, height: PHONE_H * fit.scale }}>
              <div className="relative mx-auto w-[300px] origin-top" style={{ transform: `scale(${fit.scale})` }}>
                {/* Side buttons */}
                <span aria-hidden="true" className="absolute top-[88px] -left-[3px] h-7 w-[3px] rounded-l bg-[#2a2b28]" />
                <span aria-hidden="true" className="absolute top-[132px] -left-[3px] h-12 w-[3px] rounded-l bg-[#2a2b28]" />
                <span aria-hidden="true" className="absolute top-[192px] -left-[3px] h-12 w-[3px] rounded-l bg-[#2a2b28]" />
                <span aria-hidden="true" className="absolute top-[150px] -right-[3px] h-16 w-[3px] rounded-r bg-[#2a2b28]" />
                {/* Titanium frame, then the black bezel, then the screen */}
                <div className="rounded-[52px] bg-gradient-to-br from-[#5a5b57] via-[#2b2c29] to-[#4a4b47] p-[3px] shadow-[0_50px_90px_-30px_rgb(14_15_12/0.55),0_20px_40px_-20px_rgb(14_15_12/0.4)]">
                  <div className="rounded-[49px] bg-black p-[9px]">
                    <div className="relative overflow-hidden rounded-[40px] bg-surface">
                      {/* Status bar and Dynamic Island */}
                      <div aria-hidden="true" className="relative flex h-12 items-center justify-between px-7 pt-1 text-[12px] font-semibold text-ink">
                        <span className="num">8:00</span>
                        <span className="absolute top-2.5 left-1/2 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-black" />
                        <span className="flex items-center gap-1">
                          <svg width="16" height="10" viewBox="0 0 16 10" fill="currentColor"><rect x="0" y="6" width="3" height="4" rx="0.8" /><rect x="4.3" y="4" width="3" height="6" rx="0.8" /><rect x="8.6" y="2" width="3" height="8" rx="0.8" /><rect x="12.9" y="0" width="3" height="10" rx="0.8" /></svg>
                          <svg width="22" height="11" viewBox="0 0 22 11" fill="none"><rect x="0.5" y="0.5" width="18" height="10" rx="3" stroke="currentColor" opacity="0.4" /><rect x="2" y="2" width="12" height="7" rx="1.8" fill="currentColor" /><rect x="19.5" y="3.5" width="1.8" height="4" rx="0.9" fill="currentColor" opacity="0.4" /></svg>
                        </span>
                      </div>
                      <div className="h-[468px] overflow-hidden px-5 pt-3">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={active}
                            initial={reduce ? false : { opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.45, ease: EASE }}
                          >
                            <Screen step={active} />
                          </motion.div>
                        </AnimatePresence>
                      </div>
                      {/* Tab bar */}
                      <div aria-hidden="true" className="grid h-[52px] grid-cols-4 border-t border-line pt-2 text-[10px]">
                        {[
                          { icon: Route, label: 'Plan', on: active < 2 },
                          { icon: CalendarDays, label: 'My day', on: active === 2 },
                          { icon: Megaphone, label: 'Reports', on: false },
                          { icon: User, label: 'You', on: false },
                        ].map((t) => (
                          <span key={t.label} className={`flex flex-col items-center gap-1 ${t.on ? 'text-signal-deep' : 'text-muted'}`}>
                            <t.icon className="h-[18px] w-[18px]" />
                            {t.label}
                          </span>
                        ))}
                      </div>
                      {/* Home indicator */}
                      <div aria-hidden="true" className="flex h-7 items-center justify-center">
                        <span className="h-[5px] w-28 rounded-full bg-ink/80" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
