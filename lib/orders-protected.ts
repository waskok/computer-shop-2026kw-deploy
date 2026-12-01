import 'server-only';
import type { PrismaClient } from './generated/prisma/client';
import type { SessionResolver } from './cart-protected';
import {
  checkoutUserCart,
  getOrdersByUserId,
  getUserOrderById,
} from './order-service';
import type {
  CheckoutResult,
  OrderDetailResult,
  OrderListResult,
} from './order-types';
import { getPrisma } from './prisma';
import { getCurrentSession } from './session';

const UNAUTHORIZED = {
  ok: false as const,
  code: 'UNAUTHORIZED' as const,
  message: 'Zaloguj się przez GitHub, aby zarządzać zamówieniami.',
};

export function createProtectedOrderHandlers(deps: {
  getSession: SessionResolver;
  getPrisma: () => PrismaClient;
}) {
  async function resolveUserId(): Promise<string | null> {
    const session = await deps.getSession();
    const userId = session?.user?.id;
    return typeof userId === 'string' && userId.length > 0 ? userId : null;
  }

  return {
    async checkout(rawIdempotencyKey: unknown): Promise<CheckoutResult> {
      const userId = await resolveUserId();
      if (!userId) {
        return UNAUTHORIZED;
      }

      return checkoutUserCart(deps.getPrisma(), userId, rawIdempotencyKey);
    },

    async getMyOrders(): Promise<OrderListResult> {
      const userId = await resolveUserId();
      if (!userId) {
        return UNAUTHORIZED;
      }

      const orders = await getOrdersByUserId(deps.getPrisma(), userId);
      return { ok: true, orders };
    },

    async getMyOrderById(rawOrderId: unknown): Promise<OrderDetailResult> {
      const userId = await resolveUserId();
      if (!userId) {
        return UNAUTHORIZED;
      }

      const order = await getUserOrderById(deps.getPrisma(), userId, rawOrderId);
      if (!order) {
        return {
          ok: false,
          code: 'NOT_FOUND',
          message: 'Nie znaleziono zamówienia.',
        };
      }

      return { ok: true, order };
    },
  };
}

export const protectedOrders = createProtectedOrderHandlers({
  getSession: getCurrentSession,
  getPrisma,
});