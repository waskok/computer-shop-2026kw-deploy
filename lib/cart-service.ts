import 'server-only';
import type { PrismaClient } from './generated/prisma/client';
import {
  CART_MAX_QUANTITY,
  parseCartItemId,
  parseCartProductId,
  parseCartQuantity,
  type CartItemView,
  type CartMutationResult,
  type CartSummaryView,
} from './cart-validation';

const ITEM_NOT_FOUND_MESSAGE = 'Nie znaleziono pozycji w Twoim koszyku.';

export async function getCartByUserId(
  prisma: PrismaClient,
  userId: string
): Promise<CartSummaryView> {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        orderBy: { id: 'asc' },
        include: {
          product: {
            select: {
              id: true,
              code: true,
              name: true,
              image: true,
              price: true,
              amount: true,
            },
          },
        },
      },
    },
  });

  if (!cart || cart.items.length === 0) {
    return {
      items: [],
      totalItems: 0,
      totalPrice: '0',
      hasStockIssues: false,
    };
  }

  let totalItems = 0;
  let totalPriceBigInt = BigInt(0);
  let hasStockIssues = false;

  const items: CartItemView[] = cart.items.map((item) => {
    const unitPrice = item.product.price;
    const lineTotalBigInt = BigInt(unitPrice) * BigInt(item.quantity);
    totalItems += item.quantity;
    totalPriceBigInt += lineTotalBigInt;

    const exceedsStock = item.quantity > item.product.amount;
    if (exceedsStock) {
      hasStockIssues = true;
    }

    return {
      id: item.id,
      productId: item.product.id,
      productCode: item.product.code,
      productName: item.product.name,
      productImage: item.product.image,
      unitPrice,
      quantity: item.quantity,
      lineTotal: lineTotalBigInt.toString(),
      availableAmount: item.product.amount,
      exceedsStock,
    };
  });

  return {
    items,
    totalItems,
    totalPrice: totalPriceBigInt.toString(),
    hasStockIssues,
  };
}


export async function addProductToUserCart(
  prisma: PrismaClient,
  userId: string,
  rawProductId: unknown
): Promise<CartMutationResult> {
  const productId = parseCartProductId(rawProductId);
  if (productId === null) {
    return {
      ok: false,
      code: 'INVALID_PRODUCT_ID',
      message: 'Niepoprawny identyfikator produktu.',
    };
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: { id: true, name: true, amount: true },
    });

    if (!product) {
      return {
        ok: false as const,
        code: 'PRODUCT_NOT_FOUND' as const,
        message: 'Wybrany produkt nie istnieje.',
      };
    }

    if (product.amount <= 0) {
      return {
        ok: false as const,
        code: 'OUT_OF_STOCK' as const,
        message: 'Produkt jest obecnie niedostępny w magazynie.',
      };
    }

    const maxAllowed = Math.min(CART_MAX_QUANTITY, product.amount);

    await tx.$executeRaw`
      INSERT INTO "Cart" ("userId", "createdAt", "updatedAt")
      VALUES (${userId}, NOW(), NOW())
      ON CONFLICT ("userId") DO NOTHING
    `;

    const cart = await tx.cart.findUniqueOrThrow({
      where: { userId },
      select: { id: true },
    });

    const upserted = await tx.$queryRaw<Array<{ id: number; quantity: number }>>`
      INSERT INTO "CartItem" ("cartId", "productId", "quantity")
      VALUES (${cart.id}, ${productId}, 1)
      ON CONFLICT ("cartId", "productId")
      DO UPDATE SET "quantity" = "CartItem"."quantity" + 1
      WHERE "CartItem"."quantity" + 1 <= ${maxAllowed}
      RETURNING "id", "quantity"
    `;

    if (upserted.length === 0) {
      if (product.amount >= CART_MAX_QUANTITY) {
        return {
          ok: false as const,
          code: 'MAX_QUANTITY_EXCEEDED' as const,
          message: `Osiągnięto maksymalny limit ${CART_MAX_QUANTITY} szt. tego produktu w koszyku.`,
        };
      }
      return {
        ok: false as const,
        code: 'INSUFFICIENT_STOCK' as const,
        message: `Nie można dodać kolejnej sztuki — dostępny stan w magazynie: ${product.amount} szt.`,
      };
    }

    return {
      ok: true as const,
      productName: product.name,
    };
  });

  if (!outcome.ok) {
    return outcome;
  }

  const cart = await getCartByUserId(prisma, userId);
  return {
    ok: true,
    cart,
    message: `Dodano „${outcome.productName}” do koszyka.`,
  };
}


export async function setUserCartItemQuantity(
  prisma: PrismaClient,
  userId: string,
  rawItemId: unknown,
  rawQuantity: unknown
): Promise<CartMutationResult> {
  const itemId = parseCartItemId(rawItemId);
  if (itemId === null) {
    return {
      ok: false,
      code: 'INVALID_ITEM_ID',
      message: ITEM_NOT_FOUND_MESSAGE,
    };
  }

  const quantity = parseCartQuantity(rawQuantity);
  if (quantity === null) {
    return {
      ok: false,
      code: 'INVALID_QUANTITY',
      message: `Ilość musi być liczbą całkowitą od 1 do ${CART_MAX_QUANTITY}. Aby usunąć pozycję, użyj przycisku usuwania.`,
    };
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const lockedRows = await tx.$queryRaw<
      Array<{ id: number; cartId: number; productId: number; amount: number }>
    >`
      SELECT ci."id", ci."cartId", ci."productId", p."amount"
      FROM "CartItem" ci
      INNER JOIN "Cart" c ON c."id" = ci."cartId"
      INNER JOIN "Product" p ON p."id" = ci."productId"
      WHERE ci."id" = ${itemId}
        AND c."userId" = ${userId}
      FOR UPDATE OF ci
    `;

    const existing = lockedRows[0];
    if (!existing) {
      return {
        ok: false as const,
        code: 'NOT_FOUND' as const,
        message: ITEM_NOT_FOUND_MESSAGE,
      };
    }

    if (existing.amount <= 0) {
      return {
        ok: false as const,
        code: 'OUT_OF_STOCK' as const,
        message: 'Produkt jest obecnie niedostępny (0 szt.). Usuń pozycję z koszyka.',
      };
    }

    if (quantity > existing.amount) {
      return {
        ok: false as const,
        code: 'INSUFFICIENT_STOCK' as const,
        message: `Dostępny stan produktu w magazynie to ${existing.amount} szt.`,
      };
    }

    const updated = await tx.cartItem.updateMany({
      where: {
        id: itemId,
        cart: { userId },
      },
      data: { quantity },
    });

    if (updated.count !== 1) {
      return {
        ok: false as const,
        code: 'NOT_FOUND' as const,
        message: ITEM_NOT_FOUND_MESSAGE,
      };
    }

    return { ok: true as const };
  });

  if (!outcome.ok) {
    return outcome;
  }

  const cart = await getCartByUserId(prisma, userId);
  return {
    ok: true,
    cart,
    message: 'Zaktualizowano ilość produktu w koszyku.',
  };
}

export async function removeUserCartItem(
  prisma: PrismaClient,
  userId: string,
  rawItemId: unknown
): Promise<CartMutationResult> {
  const itemId = parseCartItemId(rawItemId);
  if (itemId === null) {
    return {
      ok: false,
      code: 'INVALID_ITEM_ID',
      message: ITEM_NOT_FOUND_MESSAGE,
    };
  }

  const deleted = await prisma.cartItem.deleteMany({
    where: {
      id: itemId,
      cart: { userId },
    },
  });

  if (deleted.count !== 1) {
    return {
      ok: false,
      code: 'NOT_FOUND' as const,
      message: ITEM_NOT_FOUND_MESSAGE,
    };
  }

  const cart = await getCartByUserId(prisma, userId);
  return {
    ok: true,
    cart,
    message: 'Usunięto pozycję z koszyka.',
  };
}