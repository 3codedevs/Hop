import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { onToast } from './store';

/** One toast at a time, above the tab bar. */
export function Toaster() {
  const [msg, setMsg] = useState<{ text: string; id: number } | null>(null);
  useEffect(() => onToast((text) => setMsg({ text, id: Date.now() })), []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 lg:bottom-8" role="status" aria-live="polite">
      <AnimatePresence>
        {msg && (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
            className="rounded-full bg-ink px-5 py-3 text-[14px] text-paper shadow-[0_18px_40px_-16px_rgb(14_15_12/0.6)]"
          >
            {msg.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function PageTitle({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <div>
      {kicker && <p className="caption text-muted">{kicker}</p>}
      <h1 className="mt-1 font-serif text-[38px] leading-[1.02] font-normal tracking-[-0.02em]">{title}</h1>
      {children && <div className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{children}</div>}
    </div>
  );
}
