import type { PrismaClient } from './generated/prisma/client';

const MAX_INT = 2147483647;

export interface StockReservationResult {
  reserved: boolean;
  remainingAmount: number | null;
}


export async function reserveProductStockAtomic(
  prisma: PrismaClient,
  productId: number,
  quantity: number
): Promise<StockReservationResult> {
  if (!Number.isSafeInteger(productId) || productId < 1 || productId > MAX_INT) {
    throw new Error(`Niepoprawne ID produktu: ${productId}`);
  }

  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_INT) {
    throw new Error(
      `Ilość do rezerwacji musi być dodatnią liczbą całkowitą: ${quantity}`
    );
  }

  const updated = await prisma.product.updateMany({
    where: {
      id: productId,
      amount: { gte: quantity },
    },
    data: {
      amount: { decrement: quantity },
    },
  });

  const current = await prisma.product.findUnique({
    where: { id: productId },
    select: { amount: true },
  });

  return {
    reserved: updated.count === 1,
    remainingAmount: current?.amount ?? null,
  };
}