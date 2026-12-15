import { useState } from 'react';
import { ChevronRight, FileText, LoaderCircle, LocateFixed, Trash2 } from 'lucide-react';
import { Link } from '../../components/Link';
import { deleteMyData, useAccount } from '../account';
import { Dialog, DemoNote, PrimaryButton } from '../Dialog';
import { locationOkStore, toast, useLocationOk } from '../store';

/** The Privacy rows on Account: the policy, location, and deleting your data. */
export function PrivacyRows() {
  const located = useLocationOk();
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <Link to="/app/privacy" className="flex min-h-14 w-full items-center justify-between rounded-none px-4 text-[15px] hover:bg-ink/4">
        <span className="flex items-center gap-2"><FileText className="h-4 w-4" aria-hidden="true" /> Privacy policy</span>
        <ChevronRight className="h-4 w-4 text-muted" />
      </Link>
      <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-4 py-2 text-[15px] hover:bg-ink/4">
        <span className="flex items-center gap-2">
          <LocateFixed className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <span className="block">Use my location</span>
            <span className="block text-[13px] text-muted">Only when you tap “Use my location”. It stays on this phone.</span>
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={located}
          onChange={(e) => {
            locationOkStore.set(e.target.checked);
            toast(e.target.checked ? 'Hop can use your location when you ask.' : 'Hop won’t use your location. You can also turn it off in your browser.');
          }}
          className="h-5 w-5 shrink-0 accent-[var(--color-signal)]"
        />
      </label>
      <button type="button" onClick={() => setDeleting(true)} className="flex min-h-14 w-full items-center gap-2 px-4 text-left text-[15px] text-signal-deep hover:bg-ink/4">
        <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete my data
      </button>
      <DeleteDataDialog open={deleting} onClose={() => setDeleting(false)} />
    </>
  );
}

function DeleteDataDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const close = () => {
    if (busy) return;
    setError(undefined);
    onClose();
  };

  const remove = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await deleteMyData();
      setBusy(false);
      onClose();
      toast(user ? 'Your account and data are deleted.' : 'Everything Hop kept on this phone is deleted.');
    } catch (err) {
      setBusy(false);
      setError((err as Error).message);
    }
  };

  return (
    <Dialog
      open={open}
      title={user ? 'Delete your account?' : 'Delete your data?'}
      onClose={close}
      footer={
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => void remove()}
            disabled={busy}
            className="hop-press inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-signal-deep text-[15px] font-semibold text-white disabled:opacity-60"
          >
            {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {user ? 'Delete my account and data' : 'Delete data on this phone'}
          </button>
          <PrimaryButton tone="ink" onClick={close} disabled={busy}>Keep my data</PrimaryButton>
        </div>
      }
    >
      {user ? (
        <>
          <p className="text-[15px] leading-relaxed">
            This deletes the Hop account for <span className="font-semibold">{user.email}</span> straight away. You can’t undo it.
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] leading-relaxed">
            <li>Your saved places, saved trips and settings, in your account and on this phone</li>
            <li>Your email address and sign-in</li>
            <li>Everything else Hop keeps on this phone, like recent trips and your home-safe contact</li>
          </ul>
          <DemoNote>Fuel or fare reports you sent stay, because other riders rely on them, but your name is taken off them. You can make a new account later with the same email.</DemoNote>
        </>
      ) : (
        <>
          <p className="text-[15px] leading-relaxed">You’re not signed in, so Hop only has data on this phone. This deletes all of it. You can’t undo it.</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] leading-relaxed">
            <li>Saved places, saved trips and recent trips</li>
            <li>Your home-safe contact</li>
            <li>Settings, bookings, cards and everything else in the demo</li>
          </ul>
        </>
      )}
      {error && <p role="alert" className="mt-4 text-[14px] text-signal-deep">{error}</p>}
    </Dialog>
  );
}

/** Asked once, before the browser's own prompt, so people know what location is for. */
export function LocationAskDialog({ open, onAllow, onClose }: { open: boolean; onAllow: () => void; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      title="Use your location?"
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-2">
          <PrimaryButton
            onClick={() => {
              locationOkStore.set(true);
              onAllow();
            }}
          >
            Use my location
          </PrimaryButton>
          <button type="button" onClick={onClose} className="min-h-11 text-[15px] font-medium text-muted hover:text-ink">
            Not now, I’ll pick a stop
          </button>
        </div>
      }
    >
      <p className="text-[15px] leading-relaxed">Hop finds the stop nearest to you, so you don’t have to search for it.</p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] leading-relaxed">
        <li>Only when you tap “Use my location”, never in the background</li>
        <li>Worked out on this phone. Hop doesn’t send or keep where you are</li>
        <li>Turn it off any time in Account, or in your browser</li>
      </ul>
      <p className="mt-3 text-[14px] text-muted">
        Your browser will ask too. <Link to="/app/privacy" onClick={onClose} className="underline underline-offset-2">Read the privacy policy</Link>
      </p>
    </Dialog>
  );
}
