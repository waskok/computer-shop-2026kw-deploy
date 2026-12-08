export const MAX_SAFE_INT32 = 2147483647;

export type OrderStatusCode =
  | 'PENDING'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED';

export const ORDER_STATUS_LABELS: Record<OrderStatusCode, string> = {
  PENDING: 'Oczekujące',
  PAID: 'Opłacone',
  PROCESSING: 'W realizacji',
  SHIPPED: 'Wysłane',
  COMPLETED: 'Zrealizowane',
  CANCELLED: 'Anulowane',
};

export interface OrderItemView {
  id: number;
  productId: number | null;
  productName: string;
  productCode: string;
  unitPrice: number;
  quantity: number;
  lineTotal: string;
}

export interface OrderView {
  id: number;
  orderNumber: string;
  status: OrderStatusCode;
  totalPrice: string;
  createdAt: string;
  items: OrderItemView[];
}

export type CheckoutErrorCode =
  | 'UNAUTHORIZED'
  | 'INVALID_IDEMPOTENCY_KEY'
  | 'EMPTY_CART'
  | 'INSUFFICIENT_STOCK'
  | 'DATABASE_ERROR';

export type CheckoutResult =
  | {
      ok: true;
      order: OrderView;
      idempotentReplay: boolean;
      message: string;
    }
  | {
      ok: false;
      code: CheckoutErrorCode;
      message: string;
    };

export type OrderListResult =
  | { ok: true; orders: OrderView[] }
  | { ok: false; code: 'UNAUTHORIZED'; message: string };

export type OrderDetailResult =
  | { ok: true; order: OrderView }
  | { ok: false; code: 'UNAUTHORIZED' | 'NOT_FOUND'; message: string };

export function parseOrderId(raw: unknown): number | null {
  if (typeof raw === 'number') {
    if (!Number.isSafeInteger(raw) || raw < 1 || raw > MAX_SAFE_INT32) {
      return null;
    }
    return raw;
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^[1-9]\d*$/.test(trimmed)) {
      return null;
    }
    const parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_SAFE_INT32) {
      return null;
    }
    return parsed;
  }

  return null;
}

export function parseIdempotencyKey(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length < 8 || trimmed.length > 128) {
    return null;
  }
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}