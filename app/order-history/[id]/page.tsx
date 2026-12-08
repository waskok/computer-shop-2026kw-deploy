import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { formatDate, formatPrice } from '@/lib/formatters';
import { getUserOrderById } from '@/lib/order-service';
import { ORDER_STATUS_LABELS } from '@/lib/order-types';
import { getPrisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/session';
import OrderHistoryLoginPrompt from '../OrderHistoryLoginPrompt';

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  await connection();
  const { id } = await params;
  const session = await getCurrentSession();

  if (!session?.user) {
    return <OrderHistoryLoginPrompt callbackPath={`/order-history/${id}`} />;
  }

  const order = await getUserOrderById(getPrisma(), session.user.id, id);
  if (!order) {
    notFound();
  }

  return (
    <section className="space-y-6">
      <p>
        <Link
          href="/order-history"
          className="inline-block rounded-md bg-slate-700 px-4 py-2 text-sm font-semibold text-slate-50 no-underline transition hover:bg-slate-600"
        >
          &larr; Wróć do historii zamówień
        </Link>
      </p>

      <article className="space-y-5 rounded-xl border border-slate-300 bg-stone-100 p-6 text-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-950">
              Zamówienie {order.orderNumber}
            </h1>
            <p className="text-sm text-slate-600">
              Data złożenia: {formatDate(order.createdAt)}
            </p>
          </div>
          <span className="rounded bg-slate-200 px-3 py-1 text-sm font-bold text-slate-800">
            {ORDER_STATUS_LABELS[order.status]}
          </span>
        </div>

        <ul className="divide-y divide-slate-200">
          {order.items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
            >
              <div className="space-y-0.5">
                <p className="font-bold text-slate-950">{item.productName}</p>
                <p className="text-xs text-slate-600">
                  Kod z chwili zakupu: {item.productCode}
                </p>
                {item.productId !== null ? (
                  <Link
                    href={`/product-list/${item.productId}`}
                    className="text-xs font-semibold text-blue-700 underline"
                  >
                    Zobacz aktualną stronę produktu
                  </Link>
                ) : (
                  <span className="inline-block rounded bg-amber-200 px-2 py-0.5 text-xs text-amber-900">
                    Produkt został usunięty z katalogu (dane utrwalone)
                  </span>
                )}
              </div>

              <div className="text-right">
                <p className="text-slate-700">
                  {item.quantity} &times; {formatPrice(item.unitPrice)}
                </p>
                <p className="text-base font-bold text-slate-950">
                  {formatPrice(item.lineTotal)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between border-t border-slate-300 pt-4">
          <span className="text-base font-semibold text-slate-800">
            Suma zamówienia (utrwalona)
          </span>
          <strong className="text-2xl text-slate-950">
            {formatPrice(order.totalPrice)}
          </strong>
        </div>
      </article>
    </section>
  );
}