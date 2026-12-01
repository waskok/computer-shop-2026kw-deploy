import 'server-only';
import type { PrismaClient } from './generated/prisma/client';
import {
  addProductToUserCart,
  getCartByUserId,
  removeUserCartItem,
  setUserCartItemQuantity,
} from './cart-service';
import type { CartMutationResult, CartReadResult } from './cart-validation';
import { getPrisma } from './prisma';
import { getCurrentSession } from './session';

export interface AuthenticatedSession {
  user: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
}

export type SessionResolver = () => Promise<AuthenticatedSession | null>;

const UNAUTHORIZED_RESULT = {
  ok: false as const,
  code: 'UNAUTHORIZED' as const,
  message: 'Zaloguj się przez GitHub, aby korzystać z koszyka.',
};

export function createProtectedCartHandlers(deps: {
  getSession: SessionResolver;
  getPrisma: () => PrismaClient;
}) {
  async function resolveAuthenticatedUserId(): Promise<string | null> {
    const session = await deps.getSession();
    const userId = session?.user?.id;
    return typeof userId === 'string' && userId.length > 0 ? userId : null;
  }

  return {
    async getMyCart(): Promise<CartReadResult> {
      const userId = await resolveAuthenticatedUserId();
      if (!userId) {
        return UNAUTHORIZED_RESULT;
      }

      const cart = await getCartByUserId(deps.getPrisma(), userId);
      return { ok: true, cart };
    },

    async addProduct(rawProductId: unknown): Promise<CartMutationResult> {
      const userId = await resolveAuthenticatedUserId();
      if (!userId) {
        return UNAUTHORIZED_RESULT;
      }

      return addProductToUserCart(deps.getPrisma(), userId, rawProductId);
    },

    async setQuantity(
      rawItemId: unknown,
      rawQuantity: unknown
    ): Promise<CartMutationResult> {
      const userId = await resolveAuthenticatedUserId();
      if (!userId) {
        return UNAUTHORIZED_RESULT;
      }

      return setUserCartItemQuantity(
        deps.getPrisma(),
        userId,
        rawItemId,
        rawQuantity
      );
    },

    async removeItem(rawItemId: unknown): Promise<CartMutationResult> {
      const userId = await resolveAuthenticatedUserId();
      if (!userId) {
        return UNAUTHORIZED_RESULT;
      }

      return removeUserCartItem(deps.getPrisma(), userId, rawItemId);
    },
  };
}


export const protectedCart = createProtectedCartHandlers({
  getSession: getCurrentSession,
  getPrisma,
});