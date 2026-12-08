import Link from 'next/link';
import { connection } from 'next/server';
import { formatDate, formatPrice } from '@/lib/formatters';
import { getOrdersByUserId } from '@/lib/order-service';
import { ORDER_STATUS_LABELS } from '@/lib/order-types';
import { getPrisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/session';
import OrderHistoryLoginPrompt from './OrderHistoryLoginPrompt';

export default async function OrderHistoryPage() {
  await connection();
  const session = await getCurrentSession();

  if (!session?.user) {
    return <OrderHistoryLoginPrompt />;
  }

  const orders = await getOrdersByUserId(getPrisma(), session.user.id);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Historia zamówień</h1>
        <p className="mt-1 text-sm text-slate-300">
          Konto: {session.user.name || session.user.email}
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="space-y-4 rounded-xl border border-white/15 bg-white/5 p-6">
          <p className="text-slate-200">
            Nie masz jeszcze żadnych złożonych zamówień.
          </p>
          <Link
            href="/product-list"
            className="inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white no-underline transition hover:bg-blue-500"
          >
            Przejdź do katalogu produktów
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="space-y-4 rounded-xl border border-slate-300 bg-stone-100 p-5 text-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-950">
                    <Link
                      href={`/order-history/${order.id}`}
                      className="text-slate-950 no-underline hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                  </h2>
                  <p className="text-xs text-slate-600">
                    Złożono: {formatDate(order.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded bg-slate-200 px-2.5 py-1 text-xs font-bold text-slate-800">
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                  <strong className="text-lg text-slate-950">
                    {formatPrice(order.totalPrice)}
                  </strong>
                </div>
              </div>

              <ul className="space-y-2 text-sm">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">
                        {item.productName}
                      </span>{' '}
                      <span className="text-xs text-slate-600">
                        ({item.productCode})
                      </span>
                      {item.productId === null && (
                        <span className="ml-2 rounded bg-amber-200 px-1.5 py-0.5 text-xs text-amber-900">
                          Archiwalny produkt
                        </span>
                      )}
                    </div>
                    <div className="text-slate-800">
                      {item.quantity} &times; {formatPrice(item.unitPrice)} ={' '}
                      <strong>{formatPrice(item.lineTotal)}</strong>
                    </div>
                  </li>
                ))}
              </ul>

              <div>
                <Link
                  href={`/order-history/${order.id}`}
                  className="inline-block rounded-md bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white no-underline transition hover:bg-slate-700"
                >
                  Szczegóły zamówienia
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}