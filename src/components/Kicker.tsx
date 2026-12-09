import type { ReactNode } from 'react';

/** Section label: the section name in small plain text above the heading. */
export function Kicker({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return <p className={`text-[14px] ${dark ? 'text-chalk/60' : 'text-muted'}`}>{children}</p>;
}
