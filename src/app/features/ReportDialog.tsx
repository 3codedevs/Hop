import { useState } from 'react';
import { usePlaces } from '../api';
import { Choice, DemoNote, Dialog, Field, Group, PrimaryButton, inputClass } from '../Dialog';
import { reportsStore, toast, uid, type ReportKind } from '../store';
import { REPORT_KINDS } from './data';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Stops to offer first, e.g. the ones on your route. */
  suggest?: string[];
}

/** Tell other commuters what's happening on a road. */
export function ReportDialog({ open, onClose, suggest = [] }: Props) {
  const { data: places = [] } = usePlaces();
  const [kind, setKind] = useState<ReportKind>('jam');
  const [placeId, setPlaceId] = useState(suggest[0] ?? '');
  const [note, setNote] = useState('');
  const sorted = [...places].sort((a, b) => Number(suggest.includes(b.id)) - Number(suggest.includes(a.id)) || a.name.localeCompare(b.name));
  const place = places.find((p) => p.id === placeId);

  const send = () => {
    if (!place) return;
    reportsStore.set([{ id: uid(), kind, placeId, note: note.trim(), on: new Date().toISOString() }, ...reportsStore.get()].slice(0, 50));
    toast(`Thanks. Reported near ${place.name}.`);
    setNote('');
    onClose();
  };

  return (
    <Dialog open={open} title="Report a problem" onClose={onClose} footer={<PrimaryButton onClick={send} disabled={!place}>Send report</PrimaryButton>}>
      <Group label="What’s happening?">
          {REPORT_KINDS.map((k) => (
            <Choice key={k.id} selected={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</Choice>
          ))}
        </Group>
      <Field label="Where?">
        <select value={placeId} onChange={(e) => setPlaceId(e.target.value)} className={inputClass}>
          <option value="" disabled>Choose the nearest stop</option>
          {sorted.map((p) => (
            <option key={p.id} value={p.id}>{p.name} · {p.area}{suggest.includes(p.id) ? ' · on your route' : ''}</option>
          ))}
        </select>
      </Field>
      <Field label="Anything else? (optional)" hint="E.g. “Water up to the knee by the bus stop”.">
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} rows={3} className={`${inputClass} h-auto py-3`} />
      </Field>
      <DemoNote>Demo: your report is kept on this phone and shows in the staff dashboard. In the real app it would warn people heading that way.</DemoNote>
    </Dialog>
  );
}
