export const CART_MIN_QUANTITY = 1;
export const CART_MAX_QUANTITY = 99;
export const MAX_SAFE_INT32 = 2147483647;

export type CartErrorCode =
  | 'UNAUTHORIZED'
  | 'INVALID_PRODUCT_ID'
  | 'INVALID_ITEM_ID'
  | 'INVALID_QUANTITY'
  | 'PRODUCT_NOT_FOUND'
  | 'OUT_OF_STOCK'
  | 'INSUFFICIENT_STOCK'
  | 'MAX_QUANTITY_EXCEEDED'
  | 'NOT_FOUND'
  | 'DATABASE_ERROR';

export interface CartItemView {
  id: number;
  productId: number;
  productCode: string;
  productName: string;
  productImage: string;
  unitPrice: number;
  quantity: number;
  lineTotal: string;
  availableAmount: number;
  exceedsStock: boolean;
}

export interface CartSummaryView {
  items: CartItemView[];
  totalItems: number;
  totalPrice: string;
  hasStockIssues: boolean;
}

export type CartReadResult =
  | { ok: true; cart: CartSummaryView }
  | { ok: false; code: 'UNAUTHORIZED'; message: string };

export type CartMutationResult =
  | { ok: true; cart: CartSummaryView; message: string }
  | { ok: false; code: CartErrorCode; message: string };

function parsePositiveSafeInt(
  raw: unknown,
  min: number,
  max: number
): number | null {
  if (typeof raw === 'number') {
    if (!Number.isSafeInteger(raw) || raw < min || raw > max) {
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
    if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
      return null;
    }
    return parsed;
  }

  return null;
}

export function parseCartProductId(raw: unknown): number | null {
  return parsePositiveSafeInt(raw, 1, MAX_SAFE_INT32);
}

export function parseCartItemId(raw: unknown): number | null {
  return parsePositiveSafeInt(raw, 1, MAX_SAFE_INT32);
}

export function parseCartQuantity(raw: unknown): number | null {
  return parsePositiveSafeInt(raw, CART_MIN_QUANTITY, CART_MAX_QUANTITY);
}