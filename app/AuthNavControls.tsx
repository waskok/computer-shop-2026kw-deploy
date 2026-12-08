'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  authClient,
  revokeAllUserSessions,
  signInWithGitHub,
  signOutUser,
} from '@/lib/auth-client';

export default function AuthNavControls() {
  const { data: session, isPending } = authClient.useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [busyAction, setBusyAction] = useState<'in' | 'out' | 'out-all' | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn() {
    setError(null);
    setBusyAction('in');
    try {
      const result = await signInWithGitHub(pathname || '/basket');
      if (result?.error) {
        setError('Nie udało się rozpocząć logowania przez GitHub.');
        setBusyAction(null);
      }
    } catch {
      setError('Nie udało się połączyć z usługą logowania.');
      setBusyAction(null);
    }
  }

  async function handleSignOut() {
    setError(null);
    setBusyAction('out');
    try {
      const result = await signOutUser();
      if (result?.error) {
        setError('Nie udało się wylogować.');
      } else {
        router.refresh();
      }
    } catch {
      setError('Nie udało się wylogować.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSignOutAll() {
    setError(null);
    setBusyAction('out-all');
    try {
      const result = await revokeAllUserSessions();
      if (result?.error) {
        setError('Nie udało się unieważnić wszystkich sesji.');
      } else {
        router.refresh();
      }
    } catch {
      setError('Nie udało się unieważnić wszystkich sesji.');
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5 text-sm">
      {isPending ? (
        <span className="text-slate-400">Sprawdzanie sesji...</span>
      ) : session?.user ? (
        <>
          <span className="text-slate-200">
            Zalogowano:{' '}
            <strong className="text-white">
              {session.user.name || session.user.email}
            </strong>
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={busyAction !== null}
            className="cursor-pointer rounded-md border border-slate-500 bg-slate-800 px-3 py-1.5 font-semibold text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busyAction === 'out' ? 'Wylogowywanie...' : 'Wyloguj'}
          </button>
          <button
            type="button"
            onClick={handleSignOutAll}
            disabled={busyAction !== null}
            className="cursor-pointer rounded-md border border-red-400/70 bg-red-950/60 px-3 py-1.5 font-semibold text-red-100 transition hover:bg-red-900/70 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busyAction === 'out-all'
              ? 'Unieważnianie...'
              : 'Wyloguj wszędzie'}
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={handleSignIn}
          disabled={busyAction !== null}
          className="cursor-pointer rounded-md bg-blue-600 px-3.5 py-1.5 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busyAction === 'in' ? 'Przekierowanie...' : 'Zaloguj przez GitHub'}
        </button>
      )}

      {error && (
        <span role="alert" className="text-xs font-medium text-red-300">
          {error}
        </span>
      )}
    </div>
  );
}