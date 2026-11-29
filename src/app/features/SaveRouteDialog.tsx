import { useState } from 'react';
import { usePlaces } from '../api';
import { Dialog, Field, PrimaryButton, inputClass } from '../Dialog';
import { savedRoutesStore, toast } from '../store';

/** Save a daily route from scratch (the bookmark on a planned trip does the same in one tap). */
export function SaveRouteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: places = [] } = usePlaces();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [t, setT] = useState('07:30');
  const sorted = [...places].sort((a, b) => a.name.localeCompare(b.name));
  const ok = !!from && !!to && from !== to && !!t;
  const save = () => {
    savedRoutesStore.set([{ from, to, t }, ...savedRoutesStore.get().filter((r) => !(r.from === from && r.to === to))]);
    toast('Route saved. Hop will check it before you leave.');
    onClose();
  };
  const select = (value: string, set: (v: string) => void, placeholder: string) => (
    <select value={value} onChange={(e) => set(e.target.value)} className={inputClass}>
      <option value="" disabled>{placeholder}</option>
      {sorted.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.area}</option>)}
    </select>
  );
  return (
    <Dialog open={open} title="Save a route" onClose={onClose} footer={<PrimaryButton onClick={save} disabled={!ok}>Save route</PrimaryButton>}>
      <Field label="From">{select(from, setFrom, 'Where you start')}</Field>
      <Field label="To" error={from && from === to ? 'Pick two different places.' : undefined}>{select(to, setTo, 'Where you go')}</Field>
      <Field label="Usually leave at">
        <input type="time" value={t} onChange={(e) => setT(e.target.value)} className={`${inputClass} num`} />
      </Field>
    </Dialog>
  );
}
