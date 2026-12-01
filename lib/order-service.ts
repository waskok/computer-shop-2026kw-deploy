import 'server-only';
import { randomUUID } from 'node:crypto';
import type { Prisma, PrismaClient } from './generated/prisma/client';
import {
  parseIdempotencyKey,
  parseOrderId,
  type CheckoutResult,
  type OrderStatusCode,
  type OrderView,
} from './order-types';

type OrderWithItems = Prisma.OrderGetPayload<{
  include: { items: true };
}>;

class CheckoutRollbackError extends Error {
  readonly code: 'EMPTY_CART' | 'INSUFFICIENT_STOCK';

  constructor(code: 'EMPTY_CART' | 'INSUFFICIENT_STOCK', message: string) {
    super(message);
    this.code = code;
  }
}

function toOrderView(record: OrderWithItems): OrderView {
  return {
    id: record.id,
    orderNumber: record.orderNumber,
    status: record.status as OrderStatusCode,
    totalPrice: record.totalPrice.toString(),
    createdAt: record.createdAt.toISOString(),
    items: record.items
      .slice()
      .sort((a, b) => a.id - b.id)
      .map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        productCode: item.productCode,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        lineTotal: item.lineTotal.toString(),
      })),
  };
}

function generateOrderNumber(): string {
  const year = new Date().getUTCFullYear();
  const suffix = randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase();
  return `ORD-${year}-${suffix}`;
}

export async function checkoutUserCart(
  prisma: PrismaClient,
  userId: string,
  rawIdempotencyKey: unknown
): Promise<CheckoutResult> {
  const idempotencyKey = parseIdempotencyKey(rawIdempotencyKey);
  if (!idempotencyKey) {
    return {
      ok: false,
      code: 'INVALID_IDEMPOTENCY_KEY',
      message: 'Niepoprawny klucz żądania zamówienia.',
    };
  }

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const existingBeforeLock = await tx.order.findUnique({
          where: {
            userId_idempotencyKey: { userId, idempotencyKey },
          },
          include: { items: true },
        });
        if (existingBeforeLock) {
          return {
            order: toOrderView(existingBeforeLock),
            idempotentReplay: true,
          };
        }

        const lockedCarts = await tx.$queryRaw<Array<{ id: number }>>`
          SELECT "id"
          FROM "Cart"
          WHERE "userId" = ${userId}
          FOR UPDATE
        `;

        const existingAfterLock = await tx.order.findUnique({
          where: {
            userId_idempotencyKey: { userId, idempotencyKey },
          },
          include: { items: true },
        });
        if (existingAfterLock) {
          return {
            order: toOrderView(existingAfterLock),
            idempotentReplay: true,
          };
        }

        const cartId = lockedCarts[0]?.id;
        if (cartId === undefined) {
          throw new CheckoutRollbackError('EMPTY_CART', 'Twój koszyk jest pusty.');
        }

        const cartItems = await tx.cartItem.findMany({
          where: { cartId },
          orderBy: { productId: 'asc' },
          include: {
            product: {
              select: {
                id: true,
                code: true,
                name: true,
                price: true,
                amount: true,
              },
            },
          },
        });

        if (cartItems.length === 0) {
          throw new CheckoutRollbackError('EMPTY_CART', 'Twój koszyk jest pusty.');
        }

        let totalPrice = BigInt(0);
        const orderItemsData: Array<{
          productId: number;
          productName: string;
          productCode: string;
          unitPrice: number;
          quantity: number;
          lineTotal: bigint;
        }> = [];

        for (const item of cartItems) {
          const decremented = await tx.product.updateMany({
            where: {
              id: item.productId,
              amount: { gte: item.quantity },
            },
            data: {
              amount: { decrement: item.quantity },
            },
          });

          if (decremented.count !== 1) {
            throw new CheckoutRollbackError(
              'INSUFFICIENT_STOCK',
              `Brak wystarczającej liczby sztuk produktu „${item.product.name}” w magazynie.`
            );
          }

          const freshProduct = await tx.product.findUniqueOrThrow({
            where: { id: item.productId },
            select: { id: true, code: true, name: true, price: true },
          });

          const lineTotal = BigInt(freshProduct.price) * BigInt(item.quantity);
          totalPrice += lineTotal;

          orderItemsData.push({
            productId: freshProduct.id,
            productName: freshProduct.name,
            productCode: freshProduct.code,
            unitPrice: freshProduct.price,
            quantity: item.quantity,
            lineTotal,
          });
        }

        const createdOrder = await tx.order.create({
          data: {
            orderNumber: generateOrderNumber(),
            idempotencyKey,
            status: 'PENDING',
            totalPrice,
            userId,
            items: {
              create: orderItemsData,
            },
          },
          include: { items: true },
        });

        await tx.cartItem.deleteMany({
          where: { cartId },
        });

        return {
          order: toOrderView(createdOrder),
          idempotentReplay: false,
        };
      },
      { timeout: 15000 }
    );

    return {
      ok: true,
      order: result.order,
      idempotentReplay: result.idempotentReplay,
      message: result.idempotentReplay
        ? `Zamówienie ${result.order.orderNumber} zostało już wcześniej złożone.`
        : `Złożono zamówienie ${result.order.orderNumber}.`,
    };
  } catch (error) {
    if (error instanceof CheckoutRollbackError) {
      return {
        ok: false,
        code: error.code,
        message: error.message,
      };
    }
    throw error;
  }
}

export async function getOrdersByUserId(
  prisma: PrismaClient,
  userId: string
): Promise<OrderView[]> {
  const orders = await prisma.order.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: { items: true },
  });

  return orders.map(toOrderView);
}

export async function getUserOrderById(
  prisma: PrismaClient,
  userId: string,
  rawOrderId: unknown
): Promise<OrderView | null> {
  const orderId = parseOrderId(rawOrderId);
  if (orderId === null) {
    return null;
  }

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      userId,
    },
    include: { items: true },
  });

  return order ? toOrderView(order) : null;
}