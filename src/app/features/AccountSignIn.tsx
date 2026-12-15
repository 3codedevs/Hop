import { CloudCheck, CloudOff, LogOut, Mail } from 'lucide-react';
import { Link } from '../../components/Link';
import { accountsOn, retrySync, signOut, useAccount } from '../account';
import { toast } from '../store';

/** The account card at the top of Account: log in, sync status, log out. */
export function AccountSignIn() {
  const { user, sync, ready } = useAccount();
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
                toast('Logged out. Your saved things stay on this phone.');
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium ring-1 ring-line hover:ring-ink/40"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 text-muted" aria-hidden="true" />
            <div>
              <div className="text-[15px] font-semibold">Keep your places on any phone</div>
              <div className="text-[14px] text-muted">Log in or create an account with your email.</div>
            </div>
          </div>
          <Link to="/app/login?next=/app/account" className="hop-press inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-paper">
            Log in
          </Link>
        </div>
      )}
    </div>
  );
}
