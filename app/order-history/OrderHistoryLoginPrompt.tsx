'use client';

import { useState } from 'react';
import { signInWithGitHub } from '@/lib/auth-client';

interface OrderHistoryLoginPromptProps {
  callbackPath?: string;
}

export default function OrderHistoryLoginPrompt({
  callbackPath = '/order-history',
}: OrderHistoryLoginPromptProps) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    setIsPending(true);
    setError(null);
    try {
      const result = await signInWithGitHub(callbackPath);
      if (result?.error) {
        setError('Nie udało się rozpocząć logowania przez GitHub.');
        setIsPending(false);
      }
    } catch {
      setError('Nie udało się połączyć z usługą logowania.');
      setIsPending(false);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-white/15 bg-white/5 p-6">
      <h1 className="text-3xl font-bold text-white">Historia zamówień</h1>
      <p className="text-slate-200">
        Zaloguj się przez GitHub, aby przeglądać wyłącznie własne zamówienia.
      </p>
      <button
        type="button"
        onClick={handleLogin}
        disabled={isPending}
        className="cursor-pointer rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? 'Przekierowanie do GitHub...' : 'Zaloguj się przez GitHub'}
      </button>
      {error && (
        <p role="alert" className="text-sm font-medium text-red-300">
          {error}
        </p>
      )}
    </section>
  );
}