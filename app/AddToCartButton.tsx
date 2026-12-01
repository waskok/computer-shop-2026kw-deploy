'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { addProductAction } from '@/app/basket/actions';
import { signInWithGitHub } from '@/lib/auth-client';

interface AddToCartButtonProps {
  productId: number;
  disabled: boolean;
}

export default function AddToCartButton({
  productId,
  disabled,
}: AddToCartButtonProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [status, setStatus] = useState<{
    type: 'success' | 'error' | 'unauthorized';
    message: string;
  } | null>(null);

  async function handleAdd() {
    setIsPending(true);
    setStatus(null);
    try {
      const result = await addProductAction(productId);
      if (result.ok) {
        setStatus({ type: 'success', message: result.message });
        router.refresh();
      } else if (result.code === 'UNAUTHORIZED') {
        setStatus({ type: 'unauthorized', message: result.message });
      } else {
        setStatus({ type: 'error', message: result.message });
      }
    } catch {
      setStatus({
        type: 'error',
        message: 'Nie udało się dodać produktu do koszyka.',
      });
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={handleAdd}
        disabled={disabled || isPending}
        className="cursor-pointer rounded-md bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {disabled
          ? 'Niedostępny'
          : isPending
            ? 'Dodawanie...'
            : 'Dodaj do koszyka'}
      </button>

      {status?.type === 'success' && (
        <p role="status" className="text-xs font-medium text-green-800">
          {status.message}{' '}
          <Link href="/basket" className="underline">
            Przejdź do koszyka
          </Link>
        </p>
      )}

      {status?.type === 'error' && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {status.message}
        </p>
      )}

      {status?.type === 'unauthorized' && (
        <p role="alert" className="text-xs font-medium text-amber-800">
          {status.message}{' '}
          <button
            type="button"
            onClick={() => signInWithGitHub(pathname || '/basket')}
            className="cursor-pointer font-semibold underline"
          >
            Zaloguj się przez GitHub
          </button>
        </p>
      )}
    </div>
  );
}