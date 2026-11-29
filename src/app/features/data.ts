import type { ReportKind } from '../store';

export const REPORT_KINDS: { id: ReportKind; label: string }[] = [
  { id: 'jam', label: 'Traffic jam' },
  { id: 'flood', label: 'Flooding' },
  { id: 'accident', label: 'Accident' },
  { id: 'no-bus', label: 'No bus coming' },
  { id: 'checkpoint', label: 'Checkpoint' },
];

export const cardBrand = (n: string) => (/^(506|507|650)/.test(n) ? 'Verve' : n.startsWith('4') ? 'Visa' : /^(5[1-5]|2[2-7])/.test(n) ? 'Mastercard' : 'Card');

/** Card number checksum, so typos are caught before "paying". */
export const luhn = (n: string) => {
  let sum = 0;
  for (let i = 0; i < n.length; i++) {
    let d = Number(n[n.length - 1 - i]);
    if (i % 2) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return n.length >= 13 && sum % 10 === 0;
};
