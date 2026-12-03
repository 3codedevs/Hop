import { useEffect, useId, useRef, type ReactNode } from 'react';
import { layer } from './layer';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { EASE } from '../lib/ui';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Pinned at the bottom, in thumb reach. */
  footer?: ReactNode;
}

/** A bottom sheet on phones and a centred card on bigger screens. Escape and the backdrop close it. */
export function Dialog({ open, title, onClose, children, footer }: Props) {
  const reduce = useReducedMotion();
  return layer(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            className="flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-[24px] bg-paper text-ink sm:max-h-[86vh] sm:max-w-md sm:rounded-[24px]"
            initial={reduce ? false : { y: 48 }}
            animate={{ y: 0 }}
            exit={reduce ? undefined : { y: 48 }}
            transition={{ duration: 0.35, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
          >
            <Body title={title} onClose={onClose} footer={footer}>
              {children}
            </Body>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
  );
}

function Body({ title, onClose, children, footer }: Omit<Props, 'open'>) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
  }, [onClose]);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} className="flex min-h-0 flex-1 flex-col outline-none">
      <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-4 pb-2">
        <h2 id={id} className="font-serif text-[24px] leading-tight font-normal tracking-[-0.01em]">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-6">{children}</div>
      {footer && <div className="shrink-0 border-t border-line px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">{footer}</div>}
    </div>
  );
}

/** Common form pieces, so every dialog looks the same. */
/** A labelled row of choice buttons. (A <label> around several buttons would name only the first.) */
export function Group({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="mt-4 first:mt-0" role="group" aria-labelledby={id}>
      <span id={id} className="text-[13px] font-medium">{label}</span>
      <div className="mt-1.5 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="mt-4 block first:mt-0">
      <span className="text-[13px] font-medium">{label}</span>
      <div className="mt-1.5">{children}</div>
      {error ? <span className="mt-1 block text-[13px] text-signal-deep">{error}</span> : hint && <span className="mt-1 block text-[12.5px] text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass = 'h-12 w-full rounded-2xl bg-surface px-4 text-[16px] ring-1 ring-line outline-none focus:ring-2 focus:ring-ink placeholder:text-muted';

export function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-11 rounded-full border px-4 text-[14px] transition-colors ${selected ? 'border-ink bg-ink text-paper' : 'border-line bg-surface hover:border-ink/40'}`}
    >
      {children}
    </button>
  );
}

export function PrimaryButton({ children, onClick, disabled, type = 'button', tone = 'accent' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; type?: 'button' | 'submit'; tone?: 'accent' | 'ink' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`hop-press inline-flex h-13 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold disabled:bg-ink/10 disabled:text-muted ${tone === 'accent' ? 'bg-signal text-[#0E0F0C]' : 'bg-ink text-paper'}`}
    >
      {children}
    </button>
  );
}

export function DemoNote({ children }: { children: ReactNode }) {
  return <p className="mt-4 rounded-2xl bg-ink/5 px-4 py-3 text-[12.5px] leading-relaxed text-muted">{children}</p>;
}
