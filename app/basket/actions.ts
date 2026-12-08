'use server';

import { revalidatePath } from 'next/cache';
import { protectedCart } from '@/lib/cart-protected';
import type { CartMutationResult } from '@/lib/cart-validation';
import { protectedOrders } from '@/lib/orders-protected';
import type { CheckoutResult } from '@/lib/order-types';

const SAFE_DB_ERROR: CartMutationResult = {
  ok: false,
  code: 'DATABASE_ERROR',
  message: 'Nie udało się zapisać zmian w bazie danych. Spróbuj ponownie później.',
};

const SAFE_CHECKOUT_ERROR: CheckoutResult = {
  ok: false,
  code: 'DATABASE_ERROR',
  message: 'Nie udało się złożyć zamówienia. Spróbuj ponownie później.',
};

export async function addProductAction(
  productId: number
): Promise<CartMutationResult> {
  try {
    const result = await protectedCart.addProduct(productId);
    if (result.ok) {
      revalidatePath('/basket');
    }
    return result;
  } catch (error) {
    console.error('[addProductAction] Błąd zapisu koszyka:', error);
    return SAFE_DB_ERROR;
  }
}

export async function setCartItemQuantityAction(
  itemId: number,
  quantity: number
): Promise<CartMutationResult> {
  try {
    const result = await protectedCart.setQuantity(itemId, quantity);
    if (result.ok) {
      revalidatePath('/basket');
    }
    return result;
  } catch (error) {
    console.error('[setCartItemQuantityAction] Błąd aktualizacji ilości:', error);
    return SAFE_DB_ERROR;
  }
}

export async function removeCartItemAction(
  itemId: number
): Promise<CartMutationResult> {
  try {
    const result = await protectedCart.removeItem(itemId);
    if (result.ok) {
      revalidatePath('/basket');
    }
    return result;
  } catch (error) {
    console.error('[removeCartItemAction] Błąd usuwania pozycji:', error);
    return SAFE_DB_ERROR;
  }
}

export async function checkoutAction(
  idempotencyKey: string
): Promise<CheckoutResult> {
  try {
    const result = await protectedOrders.checkout(idempotencyKey);
    if (result.ok) {
      revalidatePath('/basket');
      revalidatePath('/order-history');
      revalidatePath('/product-list');
    }
    return result;
  } catch (error) {
    console.error('[checkoutAction] Błąd składania zamówienia:', error);
    return SAFE_CHECKOUT_ERROR;
  }
}