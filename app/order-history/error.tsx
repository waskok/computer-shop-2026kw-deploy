'use client';

import { startTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset?: () => void;
  retry?: () => void;
  unstable_retry?: () => void;
}

export default function OrderHistoryError({
  error,
  reset,
  retry,
  unstable_retry,
}: ErrorBoundaryProps) {
  const router = useRouter();

  useEffect(() => {
    console.error('Błąd renderowania historii zamówień:', error);
  }, [error]);

  function handleRetry() {
    if (typeof retry === 'function') {
      retry();
      return;
    }
    if (typeof unstable_retry === 'function') {
      unstable_retry();
      return;
    }
    startTransition(() => {
      router.refresh();
      reset?.();
    });
  }

  return (
    <section className="error" role="alert">
      <h1>Wystąpił błąd podczas wczytywania historii zamówień</h1>
      <p>
        Nie udało się odczytać zamówień z bazy danych. Spróbuj ponownie za
        chwilę.
      </p>
      {error.digest && (
        <p style={{ fontSize: '0.85rem', opacity: 0.8 }}>
          Identyfikator błędu: <code>{error.digest}</code>
        </p>
      )}
      <button
        type="button"
        onClick={handleRetry}
        style={{
          padding: '0.75rem 1.5rem',
          backgroundColor: '#bcbcb7',
          color: '#181817',
          border: 'none',
          borderRadius: '4px',
          fontWeight: 'bold',
          cursor: 'pointer',
          marginTop: '1rem',
        }}
      >
        Spróbuj ponownie
      </button>
    </section>
  );
}