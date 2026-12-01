'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  checkoutAction,
  removeCartItemAction,
  setCartItemQuantityAction,
} from '@/app/basket/actions';
import type { CartSummaryView } from '@/lib/cart-validation';
import { formatPrice } from '@/lib/formatters';

interface BasketClientProps {
  initialCart: CartSummaryView;
}

function createRequestKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export default function BasketClient({ initialCart }: BasketClientProps) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [itemErrors, setItemErrors] = useState<Record<number, string>>({});
  const [pendingIds, setPendingIds] = useState<Record<number, 'save' | 'remove'>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [checkoutKey, setCheckoutKey] = useState<string>(() => createRequestKey());
  const [checkoutPending, setCheckoutPending] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<{
    id: number;
    orderNumber: string;
    totalPrice: string;
  } | null>(null);

  function setItemPending(itemId: number, mode: 'save' | 'remove' | null) {
    setPendingIds((prev) => {
      const next = { ...prev };
      if (mode === null) {
        delete next[itemId];
      } else {
        next[itemId] = mode;
      }
      return next;
    });
  }

  function clearItemError(itemId: number) {
    setItemErrors((prev) => {
      if (!(itemId in prev)) return prev;
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  }

  async function handleQuantitySubmit(itemId: number, fallbackQuantity: number) {
    const rawValue = (drafts[itemId] ?? String(fallbackQuantity)).trim();
    const numericValue = rawValue === '' ? Number.NaN : Number(rawValue);

    setFeedback(null);
    setCheckoutError(null);
    clearItemError(itemId);
    setItemPending(itemId, 'save');

    try {
      const result = await setCartItemQuantityAction(itemId, numericValue);
      if (result.ok) {
        setDrafts((prev) => {
          const next = { ...prev };
          delete next[itemId];
          return next;
        });
        setCheckoutKey(createRequestKey());
        setFeedback(result.message);
        router.refresh();
      } else {
        setItemErrors((prev) => ({ ...prev, [itemId]: result.message }));
        if (result.code === 'UNAUTHORIZED') {
          router.refresh();
        }
      }
    } catch {
      setItemErrors((prev) => ({
        ...prev,
        [itemId]: 'Nie udało się zapisać ilości. Spróbuj ponownie.',
      }));
    } finally {
      setItemPending(itemId, null);
    }
  }

  async function handleRemove(itemId: number) {
    setFeedback(null);
    setCheckoutError(null);
    clearItemError(itemId);
    setItemPending(itemId, 'remove');

    try {
      const result = await removeCartItemAction(itemId);
      if (result.ok) {
        setDrafts((prev) => {
          const next = { ...prev };
          delete next[itemId];
          return next;
        });
        setCheckoutKey(createRequestKey());
        setFeedback(result.message);
        router.refresh();
      } else {
        setItemErrors((prev) => ({ ...prev, [itemId]: result.message }));
        if (result.code === 'UNAUTHORIZED') {
          router.refresh();
        }
      }
    } catch {
      setItemErrors((prev) => ({
        ...prev,
        [itemId]: 'Nie udało się usunąć pozycji. Spróbuj ponownie.',
      }));
    } finally {
      setItemPending(itemId, null);
    }
  }

  async function handleCheckout() {
    setCheckoutPending(true);
    setCheckoutError(null);
    setFeedback(null);

    try {
      const result = await checkoutAction(checkoutKey);
      if (result.ok) {
        setCompletedOrder({
          id: result.order.id,
          orderNumber: result.order.orderNumber,
          totalPrice: result.order.totalPrice,
        });
        setCheckoutKey(createRequestKey());
        setFeedback(result.message);
        router.refresh();
      } else {
        setCheckoutError(result.message);
        if (result.code === 'UNAUTHORIZED' || result.code === 'INSUFFICIENT_STOCK') {
          router.refresh();
        }
      }
    } catch {
      setCheckoutError('Nie udało się złożyć zamówienia. Spróbuj ponownie.');
    } finally {
      setCheckoutPending(false);
    }
  }

  if (initialCart.items.length === 0) {
    return (
      <div className="space-y-4 rounded-xl border border-white/15 bg-white/5 p-6">
        {completedOrder && (
          <div
            role="status"
            className="space-y-2 rounded-lg border border-green-500/60 bg-green-500/15 p-4 text-sm text-green-100"
          >
            <p className="font-semibold">
              Złożono zamówienie {completedOrder.orderNumber} na kwotę{' '}
              {formatPrice(completedOrder.totalPrice)}.
            </p>
            <Link
              href={`/order-history/${completedOrder.id}`}
              className="inline-block font-semibold text-white underline"
            >
              Zobacz szczegóły zamówienia &rarr;
            </Link>
          </div>
        )}
        <p className="text-slate-200">Twój koszyk jest pusty.</p>
        <p className="text-lg font-bold text-white">
          Suma koszyka: {formatPrice('0')}
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/product-list"
            className="inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white no-underline transition hover:bg-blue-500"
          >
            Przejdź do katalogu produktów
          </Link>
          <Link
            href="/order-history"
            className="inline-block rounded-md bg-slate-700 px-4 py-2 text-sm font-semibold text-white no-underline transition hover:bg-slate-600"
          >
            Historia zamówień
          </Link>
        </div>
      </div>
    );
  }

  const anyPending = checkoutPending || Object.keys(pendingIds).length > 0;

  return (
    <div className="space-y-6">
      {feedback && (
        <p
          role="status"
          className="rounded-lg border border-green-500/60 bg-green-500/15 px-4 py-2.5 text-sm font-medium text-green-100"
        >
          {feedback}
        </p>
      )}

      {checkoutError && (
        <p
          role="alert"
          className="rounded-lg border border-red-500/70 bg-red-500/15 px-4 py-2.5 text-sm font-medium text-red-100"
        >
          {checkoutError}
        </p>
      )}

      {initialCart.hasStockIssues && (
        <p
          role="alert"
          className="rounded-lg border border-amber-500 bg-amber-400/15 px-4 py-3 text-sm font-medium text-amber-100"
        >
          Co najmniej jedna pozycja w koszyku przekracza aktualny stan
          magazynowy. Zmniejsz jej ilość albo usuń ją z koszyka.
        </p>
      )}

      <div className="space-y-4">
        {initialCart.items.map((item) => {
          const inputId = `cart-qty-${item.id}`;
          const errorId = `cart-qty-error-${item.id}`;
          const draftValue = drafts[item.id] ?? String(item.quantity);
          const itemError = itemErrors[item.id];
          const pendingMode = pendingIds[item.id];

          return (
            <article
              key={item.id}
              className="grid grid-cols-1 items-center gap-4 rounded-xl border border-slate-300 bg-stone-100 p-4 text-slate-900 md:grid-cols-[96px_1fr_auto]"
            >
              <Link
                href={`/product-list/${item.productId}`}
                className="relative block h-24 w-24 rounded-md border border-slate-200 bg-white"
              >
                <Image
                  src={item.productImage}
                  alt={`Zdjęcie produktu ${item.productName}`}
                  fill
                  sizes="96px"
                  className="object-contain p-2"
                />
              </Link>

              <div className="space-y-1">
                <h2 className="text-lg font-bold leading-snug">
                  <Link
                    href={`/product-list/${item.productId}`}
                    className="text-slate-950 no-underline hover:underline"
                  >
                    {item.productName}
                  </Link>
                </h2>
                <p className="text-xs text-slate-600">Kod: {item.productCode}</p>
                <p className="text-sm text-slate-800">
                  Cena jednostkowa:{' '}
                  <strong>{formatPrice(item.unitPrice)}</strong>
                </p>
                <p
                  className={`text-xs font-semibold ${
                    item.availableAmount > 0 ? 'text-green-700' : 'text-red-700'
                  }`}
                >
                  Stan w magazynie: {item.availableAmount} szt.
                </p>
                {item.exceedsStock && (
                  <p role="alert" className="text-xs font-bold text-amber-800">
                    {item.availableAmount === 0
                      ? 'Produkt jest obecnie niedostępny (0 szt.). Usuń pozycję z koszyka.'
                      : `W koszyku masz ${item.quantity} szt., a dostępnych jest ${item.availableAmount} szt. Zmniejsz ilość lub usuń pozycję.`}
                  </p>
                )}
              </div>

              <div className="space-y-2 md:text-right">
                <p className="text-lg font-bold text-slate-950">
                  {formatPrice(item.lineTotal)}
                </p>

                <form
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleQuantitySubmit(item.id, item.quantity);
                  }}
                  className="flex flex-wrap items-center gap-2 md:justify-end"
                >
                  <label
                    htmlFor={inputId}
                    className="text-xs font-semibold text-slate-700"
                  >
                    Ilość:
                  </label>
                  <input
                    id={inputId}
                    name="quantity"
                    type="number"
                    min={1}
                    max={99}
                    step={1}
                    value={draftValue}
                    onChange={(event) => {
                      const val = event.target.value;
                      setDrafts((prev) => ({ ...prev, [item.id]: val }));
                    }}
                    aria-invalid={Boolean(itemError)}
                    aria-describedby={itemError ? errorId : undefined}
                    disabled={pendingMode !== undefined || checkoutPending}
                    className="w-20 rounded-md border border-slate-400 bg-white px-2 py-1 text-sm text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={pendingMode !== undefined || checkoutPending}
                    className="cursor-pointer rounded-md bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {pendingMode === 'save' ? 'Zapisywanie...' : 'Zapisz'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRemove(item.id)}
                    disabled={pendingMode !== undefined || checkoutPending}
                    className="cursor-pointer rounded-md bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {pendingMode === 'remove' ? 'Usuwanie...' : 'Usuń'}
                  </button>
                </form>

                {itemError && (
                  <p
                    id={errorId}
                    role="alert"
                    className="text-xs font-semibold text-red-700"
                  >
                    {itemError}
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/15 bg-white/5 p-5">
        <div className="space-y-1">
          <p className="text-sm text-slate-300">
            Łączna liczba sztuk:{' '}
            <strong className="text-white">{initialCart.totalItems}</strong>
          </p>
          <p className="text-2xl font-bold text-white">
            Suma koszyka: {formatPrice(initialCart.totalPrice)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/product-list"
            className="rounded-md bg-slate-700 px-4 py-2 text-sm font-semibold text-white no-underline transition hover:bg-slate-600"
          >
            Kontynuuj zakupy
          </Link>
          <button
            type="button"
            onClick={() => void handleCheckout()}
            disabled={anyPending || initialCart.hasStockIssues}
            className="cursor-pointer rounded-md bg-green-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {checkoutPending ? 'Składanie zamówienia...' : 'Złóż zamówienie'}
          </button>
        </div>
      </div>
    </div>
  );
}