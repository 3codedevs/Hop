import { useState, type FormEvent } from 'react';
import { CloudCheck, CloudOff, LoaderCircle, LogOut, Mail } from 'lucide-react';
import { Link } from '../../components/Link';
import { accountsOn, checkCode, retrySync, sendCode, signOut, useAccount, validCode, validEmail } from '../account';
import { DemoNote, Dialog, Field, inputClass, PrimaryButton } from '../Dialog';
import { toast } from '../store';

/** The account card at the top of Account: sign in, sync status, sign out. */
export function AccountSignIn() {
  const { user, sync, ready } = useAccount();
  const [open, setOpen] = useState(false);
  if (!accountsOn || !ready) return null;

  return (
    <div className="mt-6 rounded-[20px] bg-surface p-5 ring-1 ring-line">
      {user ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            {sync === 'error' ? <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-signal-deep" aria-hidden="true" /> : <CloudCheck className="mt-0.5 h-5 w-5 shrink-0 text-go" aria-hidden="true" />}
            <div className="min-w-0">
              <div className="truncate text-[15px] font-semibold">{user.email}</div>
              <div className="text-[14px] text-muted" role="status" aria-live="polite">
                {sync === 'syncing' ? 'Saving to your account…' : sync === 'error' ? 'Couldn’t save to your account. Your things are still on this phone.' : 'Saved places, trips and settings are in your account.'}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {sync === 'error' && (
              <button type="button" onClick={retrySync} className="inline-flex min-h-11 items-center rounded-full px-4 text-[14px] font-medium ring-1 ring-line hover:ring-ink/40">
                Try again
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await signOut();
                toast('Signed out. Your saved things stay on this phone.');
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium ring-1 ring-line hover:ring-ink/40"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 text-muted" aria-hidden="true" />
            <div>
              <div className="text-[15px] font-semibold">Keep your places on any phone</div>
              <div className="text-[14px] text-muted">Sign in with a code sent to your email. No password.</div>
            </div>
          </div>
          <button type="button" onClick={() => setOpen(true)} className="hop-press inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-paper">
            Sign in
          </button>
        </div>
      )}
      <SignInDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

function SignInDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const close = () => {
    onClose();
    setStep('email');
    setCode('');
    setError(undefined);
  };

  const ask = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!validEmail(email)) return setError('Enter your email, like ada@example.com.');
    setBusy(true);
    setError(undefined);
    try {
      await sendCode(email);
      setStep('code');
      setCode('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!validCode(code)) return setError('Enter the code from the email. It’s 6 digits.');
    setBusy(true);
    setError(undefined);
    try {
      await checkCode(email, code);
      close();
      toast('Signed in. Your saved places are now in your account.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      title={step === 'email' ? 'Sign in to Hop' : 'Check your email'}
      onClose={close}
      footer={
        <PrimaryButton onClick={() => void (step === 'email' ? ask() : verify())} disabled={busy}>
          {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {step === 'email' ? 'Email me a code' : 'Sign in'}
        </PrimaryButton>
      }
    >
      {step === 'email' ? (
        <form onSubmit={ask} noValidate>
          <p className="text-[15px] leading-relaxed">We’ll email you a short code. New to Hop? The same code creates your account.</p>
          <Field label="Email" error={error}>
            <input className={inputClass} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ada@example.com" autoFocus />
          </Field>
          <DemoNote>
            Anything you’ve already saved on this phone moves into your account when you sign in. Hop keeps your email, saved places, saved trips and settings, and you can delete them any time.{' '}
            <Link to="/app/privacy" onClick={close} className="underline underline-offset-2">How Hop uses your data</Link>
          </DemoNote>
        </form>
      ) : (
        <form onSubmit={verify} noValidate>
          <p className="text-[15px] leading-relaxed">
            We emailed <span className="font-semibold">{email.trim()}</span>. Tap the link in the email on this phone, or type the code if the email has one. It can take a minute to arrive. Check spam too.
          </p>
          <Field label="Code" error={error}>
            <input
              className={`${inputClass} num tracking-[0.3em]`}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              autoFocus
            />
          </Field>
          <div className="mt-3 flex flex-wrap gap-x-4">
            <button type="button" onClick={() => void ask()} disabled={busy} className="min-h-11 text-[14px] font-medium text-signal-deep disabled:opacity-50">
              Send a new code
            </button>
            <button type="button" onClick={() => setStep('email')} className="min-h-11 text-[14px] text-muted hover:text-ink">
              Use another email
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
