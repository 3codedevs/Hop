import { useState } from 'react';
import { Briefcase, ChevronRight, House, MapPin, Plus, Trash2 } from 'lucide-react';
import type { Place } from '../../../shared/types';
import { Dialog, Field, PrimaryButton, inputClass } from '../Dialog';
import { PlacePicker } from '../PlacePicker';
import { savedPlacesStore, toast, useSavedPlaces } from '../store';

type Slot = 'home' | 'work';
const SLOT: Record<Slot, { label: string; icon: typeof House }> = { home: { label: 'Home', icon: House }, work: { label: 'Work', icon: Briefcase } };

function setSlot(slot: Slot, id: string | undefined) {
  savedPlacesStore.set({ ...savedPlacesStore.get(), [slot]: id });
}

function AddPlaceDialog({ open, onClose, places }: { open: boolean; onClose: () => void; places: Place[] }) {
  const [label, setLabel] = useState('');
  const [placeId, setPlaceId] = useState('');
  const ok = label.trim().length > 0 && !!placeId;
  const save = () => {
    const s = savedPlacesStore.get();
    savedPlacesStore.set({ ...s, others: [...s.others.filter((o) => o.label !== label.trim()), { label: label.trim(), placeId }] });
    toast(`${label.trim()} saved.`);
    setLabel('');
    setPlaceId('');
    onClose();
  };
  return (
    <Dialog open={open} title="Save a place" onClose={onClose} footer={<PrimaryButton onClick={save} disabled={!ok}>Save place</PrimaryButton>}>
      <Field label="Name" hint="E.g. Gym, Mum’s house, Church.">
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={24} className={inputClass} placeholder="Gym" />
      </Field>
      <Field label="Nearest stop">
        <select value={placeId} onChange={(e) => setPlaceId(e.target.value)} className={inputClass}>
          <option value="" disabled>Choose a stop</option>
          {[...places].sort((a, b) => a.name.localeCompare(b.name)).map((p) => <option key={p.id} value={p.id}>{p.name} · {p.area}</option>)}
        </select>
      </Field>
    </Dialog>
  );
}

/** Home, Work and your own places as one-tap destinations. An empty one asks you to set it. */
export function SavedPlaceChips({ places, onGo }: { places: Place[]; onGo: (placeId: string) => void }) {
  const saved = useSavedPlaces();
  const [setting, setSetting] = useState<Slot | null>(null);
  const [adding, setAdding] = useState(false);
  const name = (id?: string) => places.find((p) => p.id === id)?.name;
  const chip = 'hop-press inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-surface px-4.5 text-[15px] hover:bg-ink/6';

  return (
    <>
      {(['home', 'work'] as Slot[]).map((slot) => {
        const S = SLOT[slot];
        const id = saved[slot];
        return (
          <button key={slot} type="button" onClick={() => (id ? onGo(id) : setSetting(slot))} className={chip} aria-label={id ? `Go ${S.label.toLowerCase()}, ${name(id)}` : `Set your ${S.label.toLowerCase()}`}>
            <S.icon className={`h-4 w-4 ${id ? 'text-signal-deep' : 'text-muted'}`} aria-hidden="true" />
            <span className={id ? '' : 'text-muted'}>{id ? S.label : `Set ${S.label.toLowerCase()}`}</span>
          </button>
        );
      })}
      {saved.others.map((o) => (
        <button key={o.label} type="button" onClick={() => onGo(o.placeId)} className={chip}>
          <MapPin className="h-4 w-4" aria-hidden="true" /> {o.label}
        </button>
      ))}
      <button type="button" onClick={() => setAdding(true)} aria-label="Save another place" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface text-muted hover:text-ink">
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>

      <PlacePicker
        open={setting !== null}
        title={setting === 'work' ? 'Where do you work?' : 'Where do you live?'}
        places={places}
        value={setting ? (saved[setting] ?? '') : ''}
        onPick={(id) => {
          if (!setting) return;
          setSlot(setting, id);
          toast(`${SLOT[setting].label} set to ${name(id)}.`);
          setSetting(null);
        }}
        onClose={() => setSetting(null)}
      />
      <AddPlaceDialog open={adding} onClose={() => setAdding(false)} places={places} />
    </>
  );
}

/** The same places as rows you can change or remove, for the Account screen. */
export function SavedPlaceRows({ places }: { places: Place[] }) {
  const saved = useSavedPlaces();
  const [setting, setSetting] = useState<Slot | null>(null);
  const [adding, setAdding] = useState(false);
  const name = (id?: string) => places.find((p) => p.id === id)?.name;
  const row = 'flex min-h-15 w-full items-center justify-between gap-3 px-5 text-left text-[16px] hover:bg-ink/3';

  return (
    <>
      {(['home', 'work'] as Slot[]).map((slot) => {
        const S = SLOT[slot];
        const id = saved[slot];
        return (
          <div key={slot} className="flex items-center">
            <button type="button" onClick={() => setSetting(slot)} className={row}>
              <span className="flex items-center gap-4">
                <S.icon className="h-5 w-5 text-muted" aria-hidden="true" /> {S.label} <span className="text-muted">{name(id) ?? 'Add'}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink/30" />
            </button>
            {id && (
              <button type="button" onClick={() => setSlot(slot, undefined)} aria-label={`Remove ${S.label.toLowerCase()}`} className="mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted hover:text-signal-deep">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        );
      })}
      {saved.others.map((o) => (
        <div key={o.label} className="flex min-h-15 items-center justify-between gap-3 pl-5">
          <span className="flex items-center gap-2 text-[16px]"><MapPin className="h-5 w-5 text-muted" aria-hidden="true" /> {o.label} <span className="text-muted">{name(o.placeId)}</span></span>
          <button
            type="button"
            onClick={() => savedPlacesStore.set({ ...saved, others: saved.others.filter((x) => x.label !== o.label) })}
            aria-label={`Remove ${o.label}`}
            className="mr-2 grid h-11 w-11 place-items-center rounded-full text-muted hover:text-signal-deep"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => setAdding(true)} className={`${row} text-muted`}>
        <span className="flex items-center gap-4"><Plus className="h-5 w-5 text-muted" aria-hidden="true" /> Add a place</span>
      </button>

      <PlacePicker
        open={setting !== null}
        title={setting === 'work' ? 'Where do you work?' : 'Where do you live?'}
        places={places}
        value={setting ? (saved[setting] ?? '') : ''}
        onPick={(id) => {
          if (!setting) return;
          setSlot(setting, id);
          toast(`${SLOT[setting].label} set to ${name(id)}.`);
          setSetting(null);
        }}
        onClose={() => setSetting(null)}
      />
      <AddPlaceDialog open={adding} onClose={() => setAdding(false)} places={places} />
    </>
  );
}
