import { useRef, useState } from 'react';
import { Camera, Check, ImagePlus, ShieldAlert, ShieldCheck } from 'lucide-react';
import { DemoNote, Dialog, PrimaryButton, inputClass } from '../Dialog';
import { toast, updateCheck, useChecks, type CarCheck, type CheckPhoto } from '../store';

/** The six shots that settle almost every damage argument. */
const SLOTS = [
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'left', label: 'Driver side' },
  { id: 'right', label: 'Passenger side' },
  { id: 'inside', label: 'Inside' },
  { id: 'dash', label: 'Fuel and mileage' },
] as const;

const stampTime = (d: Date) => d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Shrinks a photo and burns the time and side into it, like a dashcam stamp, so it can't be swapped later. */
async function stamp(source: CanvasImageSource & { width: number; height: number }, label: string, when: Date) {
  const w = 480;
  const h = Math.round((source.height / source.width) * w);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.drawImage(source, 0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.fillRect(0, h - 28, w, 28);
  g.fillStyle = '#fff';
  g.font = '600 13px system-ui, sans-serif';
  g.fillText(`${label} · ${stampTime(when)} · Hop check`, 10, h - 10);
  return c.toDataURL('image/jpeg', 0.6);
}

async function fromFile(file: File, label: string) {
  const bmp = await createImageBitmap(file);
  const now = new Date();
  const src = await stamp(bmp, label, now);
  bmp.close();
  return { src, at: now.toISOString() };
}

/** A drawn stand-in, for trying the demo on a laptop with no car nearby. */
async function sample(label: string, slot: string, damaged: boolean) {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 320;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 480, 320);
  grad.addColorStop(0, '#D9D4CA');
  grad.addColorStop(1, '#B9B2A5');
  g.fillStyle = grad;
  g.fillRect(0, 0, 480, 320);
  // A simple car body
  g.fillStyle = '#3F4A5A';
  g.beginPath();
  g.roundRect(60, 150, 360, 90, 24);
  g.fill();
  g.beginPath();
  g.roundRect(130, 95, 210, 75, 26);
  g.fill();
  g.fillStyle = '#1C1D1A';
  for (const x of [130, 350]) {
    g.beginPath();
    g.arc(x, 240, 32, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.font = '600 18px system-ui, sans-serif';
  g.fillText(`Sample photo: ${label}`, 16, 30);
  if (damaged && slot === 'left') {
    g.strokeStyle = '#E5482B';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(200, 185);
    g.lineTo(290, 205);
    g.stroke();
    g.beginPath();
    g.arc(245, 195, 46, 0, Math.PI * 2);
    g.stroke();
  }
  const now = new Date();
  return { src: await stamp(c, label, now), at: now.toISOString() };
}

type Phase = 'pickup' | 'back';

interface Props {
  open: boolean;
  onClose: () => void;
  /** The booking or request this check belongs to. */
  checkId: string;
  carName: string;
  /** Owners settle the deposit; renters only take and see photos. */
  owner?: boolean;
}

export function CarCheckDialog({ open, onClose, checkId, carName, owner }: Props) {
  const check = useChecks()[checkId];
  const phase: Phase | 'compare' = !check?.pickupDone ? 'pickup' : !check.backDone ? 'back' : 'compare';
  const title = phase === 'pickup' ? 'Pickup photos' : phase === 'back' ? 'Return photos' : 'Before and after';
  const shots = phase === 'compare' ? {} : (check?.[phase] ?? {});
  const count = SLOTS.filter((s) => shots[s.id]).length;
  const [busy, setBusy] = useState(false);

  const set = (slot: string, photo: CheckPhoto) => updateCheck(checkId, carName, (c) => ({ ...c, [phase]: { ...c[phase as Phase], [slot]: photo } }));

  const fillSamples = async () => {
    if (phase === 'compare') return;
    setBusy(true);
    for (const s of SLOTS) if (!shots[s.id]) set(s.id, await sample(s.label, s.id, phase === 'back'));
    setBusy(false);
  };

  const finish = () => {
    const now = new Date().toISOString();
    updateCheck(checkId, carName, (c) => (phase === 'pickup' ? { ...c, pickupDone: now } : { ...c, backDone: now }));
    toast(phase === 'pickup' ? 'Pickup photos saved. Both of you can see them.' : 'Return photos saved. Compare them side by side.');
  };

  const footer =
    phase === 'compare' ? undefined : (
      <PrimaryButton onClick={finish} disabled={count < SLOTS.length}>
        {count < SLOTS.length ? `${SLOTS.length - count} more to go` : phase === 'pickup' ? 'Save pickup photos' : 'Save return photos'}
      </PrimaryButton>
    );

  return (
    <Dialog open={open} title={title} onClose={onClose} footer={footer}>
      {phase === 'compare' && check ? (
        <Compare check={check} checkId={checkId} carName={carName} owner={owner} />
      ) : (
        <>
          <p className="text-[15px] text-ink/80">
            {phase === 'pickup'
              ? `Before you drive off, take the ${carName} from all six sides. Every photo is stamped with the time, and the owner sees the same set.`
              : 'Take the same six shots when you hand the car back. Hop puts them next to the pickup photos so any new damage is plain to see.'}
          </p>
          <ul className="mt-4 grid grid-cols-2 gap-2">
            {SLOTS.map((s) => (
              <Slot key={s.id} label={s.label} photo={shots[s.id]} onPhoto={(p) => set(s.id, p)} />
            ))}
          </ul>
          <button type="button" onClick={() => void fillSamples()} disabled={busy || count === SLOTS.length} className="mt-3 inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-signal-deep disabled:opacity-40">
            <ImagePlus className="h-4 w-4" aria-hidden="true" /> {phase === 'back' ? 'Use sample photos (one has a new scratch)' : 'Use sample photos'}
          </button>
          <DemoNote>Demo: photos stay on this device. The real app would upload them so they can’t be deleted or swapped.</DemoNote>
        </>
      )}
    </Dialog>
  );
}

function Slot({ label, photo, onPhoto }: { label: string; photo?: CheckPhoto; onPhoto: (p: CheckPhoto) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  return (
    <li>
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={`relative grid aspect-[3/2] w-full place-items-center overflow-hidden rounded-2xl text-[13px] ${photo ? 'ring-2 ring-go' : 'border border-dashed border-ink/25 bg-surface text-muted hover:border-ink/50'}`}
        aria-label={photo ? `${label}, taken. Tap to retake` : `Take the ${label.toLowerCase()} photo`}
      >
        {photo ? (
          <>
            <img src={photo.src} alt="" className="h-full w-full object-cover" />
            <span className="absolute top-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-go text-white"><Check className="h-3.5 w-3.5" /></span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-1">
            <Camera className="h-5 w-5" aria-hidden="true" />
            {label}
          </span>
        )}
      </button>
      {error && <span className="mt-1 block text-[12px] text-signal-deep">{error}</span>}
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          try {
            setError('');
            onPhoto(await fromFile(file, label));
          } catch {
            setError('That photo couldn’t be read. Try another.');
          }
        }}
      />
    </li>
  );
}

function Compare({ check, checkId, carName, owner }: { check: CarCheck; checkId: string; carName: string; owner?: boolean }) {
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState('');
  const settle = (kind: 'clean' | 'damage') => {
    updateCheck(checkId, carName, (c) => ({ ...c, outcome: { kind, note: kind === 'damage' ? note.trim() : undefined, on: new Date().toISOString() } }));
    toast(kind === 'clean' ? 'Deposit released. It reaches the renter within 48 hours.' : 'Sent to Hop support with both sets of photos. The deposit is held until it’s sorted.');
    setReporting(false);
  };
  return (
    <>
      <p className="text-[15px] text-ink/80">Pickup on the left, return on the right. Look for anything new.</p>
      <ul className="mt-4 space-y-3">
        {SLOTS.map((s) => (
          <li key={s.id}>
            <div className="text-[13px] font-medium">{s.label}</div>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {[check.pickup[s.id], check.back[s.id]].map((p, i) => (
                <figure key={i} className="overflow-hidden rounded-xl ring-1 ring-line">
                  {p ? <img src={p.src} alt={`${s.label} at ${i ? 'return' : 'pickup'}`} className="aspect-[3/2] w-full object-cover" /> : <div className="aspect-[3/2] bg-ink/5" />}
                  <figcaption className="px-2 py-1 text-[11.5px] text-muted">{i ? 'Return' : 'Pickup'}{p && ` · ${stampTime(new Date(p.at))}`}</figcaption>
                </figure>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {check.outcome ? (
        <p className={`mt-5 flex items-start gap-2 rounded-2xl p-4 text-[14px] ${check.outcome.kind === 'clean' ? 'bg-go/10 text-go' : 'bg-signal/10 text-signal-deep'}`}>
          {check.outcome.kind === 'clean' ? <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> : <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />}
          {check.outcome.kind === 'clean' ? 'Returned clean. The deposit has been released.' : `Damage reported${check.outcome.note ? `: “${check.outcome.note}”` : ''}. Hop support has both sets of photos, and the deposit is held until it’s sorted.`}
        </p>
      ) : owner ? (
        reporting ? (
          <div className="mt-5">
            <label className="block">
              <span className="text-[13px] font-medium">What’s new?</span>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={3} className={`${inputClass} mt-1.5 h-auto py-3`} placeholder="New scratch on the driver-side door" />
            </label>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setReporting(false)} className="h-12 rounded-full border border-line text-[15px] font-medium">Back</button>
              <PrimaryButton tone="ink" onClick={() => settle('damage')} disabled={note.trim().length < 4}>Report it</PrimaryButton>
            </div>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setReporting(true)} className="h-13 rounded-full border border-line text-[15px] font-medium hover:border-ink/40">Report damage</button>
            <PrimaryButton onClick={() => settle('clean')}>All good</PrimaryButton>
          </div>
        )
      ) : (
        <p className="mt-5 rounded-2xl bg-ink/5 p-4 text-[14px] text-ink/80">The owner checks these too. If they see nothing new, your deposit comes back within 48 hours.</p>
      )}
    </>
  );
}
