import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { Link } from '../../components/Link';
import { Logo } from '../../components/Navbar';
import { navigate } from '../../lib/router';
import { accountsOn, emailLinkFailed, logIn, MIN_PASSWORD, openDemo, remembered, sendReset, setNewPassword, signUp, useAccount, validEmail } from '../account';
import { inputClass, PrimaryButton } from '../Dialog';
import { toast } from '../store';

type Mode = 'login' | 'signup' | 'forgot' | 'new-password' | 'signup-sent' | 'reset-sent';

const COPY: Record<Mode, { title: string; text: string; action?: string }> = {
  login: { title: 'Log in to plan your trip', text: 'Your saved places and trips are in your account.', action: 'Log in' },
  signup: { title: 'Create your account', text: 'Save your places once and use them on any phone.', action: 'Sign up' },
  forgot: { title: 'Reset your password', text: 'Enter your email and we’ll send you a link to set a new one.', action: 'Email me a link' },
  'new-password': { title: 'Set a new password', text: 'You’ll use this the next time you log in.', action: 'Save password' },
  'signup-sent': { title: 'Check your email', text: '' },
  'reset-sent': { title: 'Check your email', text: '' },
};

interface Errors {
  email?: string;
  password?: string;
  form?: string;
}

/**
 * Log in, sign up and reset a password. It stands in for any Plan screen until
 * someone logs in, and lives at /app/login for links from emails and Account.
 * `next` is where they were going; `reset` means they came from a reset email.
 */
export function LoginScreen({ next, reset = false }: { next: string; reset?: boolean }) {
  const { user } = useAccount();
  const [mode, setMode] = useState<Mode>(reset ? (user ? 'new-password' : 'forgot') : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(remembered);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>(() =>
    !user && (reset || emailLinkFailed) ? { form: reset ? 'That link has expired or was already used. Ask for a new one.' : 'That link has expired or was already used. Try logging in.' } : {},
  );
  const copy = COPY[mode];

  // Logged in (here, in another tab, or from an email link): carry on to where they were going
  useEffect(() => {
    if (user && !reset) navigate(next, { replace: true });
  }, [user, reset, next]);

  const go = (to: Mode) => {
    setMode(to);
    setErrors({});
    setPassword('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: Errors = {};
    if (mode !== 'new-password' && !validEmail(email)) found.email = 'Enter your email, like ada@example.com.';
    if (mode === 'login' && !password) found.password = 'Enter your password.';
    if ((mode === 'signup' || mode === 'new-password') && password.length < MIN_PASSWORD) found.password = `Use at least ${MIN_PASSWORD} characters.`;
    setErrors(found);
    if (found.email || found.password) return;

    setBusy(true);
    try {
      if (mode === 'login') await logIn(email, password, remember);
      else if (mode === 'signup') {
        if ((await signUp(email, password, next)) === 'confirm') go('signup-sent');
      } else if (mode === 'forgot') {
        await sendReset(email, next);
        go('reset-sent');
      } else {
        await setNewPassword(password);
        toast('Your new password is saved.');
        navigate(next, { replace: true });
      }
    } catch (err) {
      setErrors({ form: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const sent = mode === 'signup-sent' || mode === 'reset-sent';

  return (
    <main className="flex min-h-svh flex-col lg:flex-row">
      <div className="relative h-[220px] shrink-0 lg:h-auto lg:flex-1">
        <img
          src="/img/danfo-driver-1400.webp"
          srcSet="/img/danfo-driver-800.webp 800w, /img/danfo-driver-1400.webp 1400w"
          sizes="(min-width: 1024px) 50vw, 100vw"
          alt="A driver leaning on the window of a yellow danfo"
          className="absolute inset-0 h-full w-full object-cover object-[60%_55%] lg:object-[62%_50%]"
        />
      </div>

      <div className="flex flex-1 flex-col px-5 py-6 lg:px-6 lg:py-10">
        <div className="mx-auto w-full max-w-[400px]">
          <Link to="/" aria-label="Hop home" className="inline-flex min-h-11 items-center">
            <Logo />
          </Link>
        </div>

        <div className="mx-auto mt-3 w-full max-w-[400px] lg:my-auto">
          <h1 className="font-serif text-[34px] leading-[1.06] font-normal tracking-[-0.02em] lg:text-[44px]">{copy.title}</h1>

          {sent ? (
            <div role="status">
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                {mode === 'signup-sent' ? (
                  <>We sent a link to <b className="font-semibold text-ink">{email.trim()}</b>. Open it to finish signing up. Nothing after a few minutes? Check spam. If you already have an account with this email, log in or reset your password instead.</>
                ) : (
                  <>If there’s an account for <b className="font-semibold text-ink">{email.trim()}</b>, we sent it a link to set a new password. Nothing after a few minutes? Check spam.</>
                )}
              </p>
              <TextButton onClick={() => go('login')}>Back to log in</TextButton>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-2">
              <p className="text-[15px] leading-normal text-muted">{copy.text}</p>

              {!accountsOn && (
                <div className="mt-4 rounded-2xl bg-ink/5 px-4 py-3 text-[14px] leading-relaxed">
                  Accounts aren’t set up on this copy of Hop, so logging in won’t work here.{' '}
                  <button type="button" onClick={() => { openDemo(); navigate(next, { replace: true }); }} className="font-medium text-signal-deep underline underline-offset-2">
                    Open the demo
                  </button>
                </div>
              )}
              {errors.form && <p role="alert" className="mt-4 text-[14px] leading-normal text-signal-deep">{errors.form}</p>}

              {mode !== 'new-password' && (
                <Input label="Email" error={errors.email} type="email" inputMode="email" autoComplete="email" placeholder="ada@example.com" value={email} onChange={setEmail} />
              )}
              {mode !== 'forgot' && (
                <PasswordInput key={mode} isNew={mode !== 'login'} error={errors.password} value={password} onChange={setPassword} />
              )}

              {mode === 'login' && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3">
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-[14px]">
                    <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-5 w-5 accent-signal" />
                    Remember me
                  </label>
                  <TextButton onClick={() => go('forgot')}>Forgot password?</TextButton>
                </div>
              )}

              <div className={mode === 'login' ? 'mt-2' : 'mt-5'}>
                <PrimaryButton type="submit" disabled={busy}>
                  {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {copy.action}
                </PrimaryButton>
              </div>

              {mode === 'signup' && (
                <p className="mt-3 text-[13px] leading-normal text-muted">
                  See <Link to="/app/privacy" className="underline underline-offset-2">how Hop uses your data</Link>.
                </p>
              )}
              {mode === 'forgot' && <TextButton onClick={() => go('login')}>Back to log in</TextButton>}
              {(mode === 'login' || mode === 'signup') && (
                <div className="mt-5 border-t border-line pt-4">
                  <p className="text-[14px] text-muted">{mode === 'login' ? 'New to Hop?' : 'Already have an account?'}</p>
                  <button
                    type="button"
                    onClick={() => go(mode === 'login' ? 'signup' : 'login')}
                    className="hop-press mt-2.5 h-12 w-full rounded-full border border-ink text-[15px] font-semibold hover:bg-ink/5"
                  >
                    {mode === 'login' ? 'Create an account' : 'Log in'}
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

function TextButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="min-h-11 text-[14px] font-medium text-signal-deep hover:underline">
      {children}
    </button>
  );
}

interface InputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  type: string;
  autoComplete: string;
  inputMode?: 'email';
  placeholder?: string;
  /** Sits inside the field, at the right */
  end?: ReactNode;
}

function Input({ label, value, onChange, error, hint, end, ...input }: InputProps) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="mt-4">
      <label htmlFor={id} className="text-[13px] font-medium">{label}</label>
      <div className="relative mt-1.5">
        <input
          {...input}
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`${inputClass} ${end ? 'pr-18' : ''}`}
        />
        {end}
      </div>
      {note && <p id={`${id}-note`} className={`mt-1 text-[13px] ${error ? 'text-signal-deep' : 'text-muted'}`}>{note}</p>}
    </div>
  );
}

function PasswordInput({ isNew, ...rest }: { isNew: boolean; value: string; onChange: (value: string) => void; error?: string }) {
  const [show, setShow] = useState(false);
  return (
    <Input
      {...rest}
      label="Password"
      type={show ? 'text' : 'password'}
      autoComplete={isNew ? 'new-password' : 'current-password'}
      hint={isNew ? `At least ${MIN_PASSWORD} characters` : undefined}
      end={
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute top-0.5 right-1 h-11 px-3 text-[14px] font-medium">
          {show ? 'Hide' : 'Show'}
        </button>
      }
    />
  );
}
