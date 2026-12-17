import { useAccount } from './account';

/**
 * Who the app is talking to. Signed in, that's the person's own name (the part
 * of their email before the @, since Hop doesn't ask for a name). Signed out,
 * it's the demo rider, Ada.
 */
export function useIdentity() {
  const { user } = useAccount();
  if (!user) return { signedIn: false as const, name: 'Ada', fullName: 'Ada Okafor', initial: 'A', email: undefined };
  const first = user.email.split('@')[0].split(/[._\-+0-9]+/).find(Boolean) ?? '';
  const name = first ? first[0].toUpperCase() + first.slice(1) : 'there';
  return { signedIn: true as const, name, fullName: name, initial: name[0].toUpperCase(), email: user.email };
}
