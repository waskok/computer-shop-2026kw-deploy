'use client';

import { startTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface FeaturedErrorProps {
  error: Error & { digest?: string };
  reset?: () => void;
  retry?: () => void;
  unstable_retry?: () => void;
}

export default function FeaturedProductsError({
  error,
  reset,
  retry,
  unstable_retry,
}: FeaturedErrorProps) {
  const router = useRouter();

  useEffect(() => {
    console.error('Błąd wczytywania polecanych produktów:', error);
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
    <aside
      role="alert"
      className="rounded-xl border border-red-400/30 bg-red-950/30 p-4 text-sm"
    >
      <h2 className="mt-0 mb-2 text-base font-bold text-white">
        Polecane produkty
      </h2>
      <p className="mb-3 text-slate-200">
        Nie udało się wczytać polecanych produktów.
      </p>
      <button
        type="button"
        onClick={handleRetry}
        className="cursor-pointer rounded bg-stone-300 px-3 py-1.5 font-semibold text-slate-900 hover:bg-stone-200"
      >
        Ponów
      </button>
    </aside>
  );
}