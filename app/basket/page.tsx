import { connection } from 'next/server';
import { getCartByUserId } from '@/lib/cart-service';
import { getPrisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/session';
import BasketClient from './BasketClient';
import BasketLoginPrompt from './BasketLoginPrompt';

export default async function BasketPage() {
  await connection();
  const session = await getCurrentSession();

  if (!session?.user) {
    return <BasketLoginPrompt />;
  }

  const cart = await getCartByUserId(getPrisma(), session.user.id);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Twój koszyk</h1>
        <p className="mt-1 text-sm text-slate-300">
          Konto: {session.user.name || session.user.email}
        </p>
      </div>

      <BasketClient initialCart={cart} />
    </section>
  );
}