import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCartItemId,
  parseCartProductId,
  parseCartQuantity,
} from '../cart-validation';
import { sanitizeCallbackPath } from '../auth-paths';
import { formatPrice } from '../formatters';
import { createProtectedCartHandlers } from '../cart-protected';
import { createProtectedOrderHandlers } from '../orders-protected';
import { parseIdempotencyKey, parseOrderId } from '../order-types';
import { formatSafeServerError, redactSensitiveText } from '../safe-log';
import type { PrismaClient } from '../generated/prisma/client';

describe('Walidacja koszyka', () => {
  it('akceptuje poprawne ID produktu i pozycji oraz odrzuca błędne wartości', () => {
    assert.equal(parseCartProductId(1), 1);
    assert.equal(parseCartProductId('42'), 42);
    assert.equal(parseCartProductId(2147483647), 2147483647);

    assert.equal(parseCartProductId(0), null);
    assert.equal(parseCartProductId(-1), null);
    assert.equal(parseCartProductId(1.5), null);
    assert.equal(parseCartProductId(2147483648), null);
    assert.equal(parseCartProductId('01'), null);
    assert.equal(parseCartProductId('12abc'), null);
    assert.equal(parseCartProductId(Number.NaN), null);
    assert.equal(parseCartProductId(null), null);

    assert.equal(parseCartItemId(7), 7);
    assert.equal(parseCartItemId(0), null);
    assert.equal(parseCartItemId(-3), null);
    assert.equal(parseCartItemId(2.5), null);
  });

  it('akceptuje ilości od 1 do 99 i odrzuca 0, ujemne, ułamki oraz powyżej 99', () => {
    assert.equal(parseCartQuantity(1), 1);
    assert.equal(parseCartQuantity(99), 99);
    assert.equal(parseCartQuantity('15'), 15);

    assert.equal(parseCartQuantity(0), null);
    assert.equal(parseCartQuantity('0'), null);
    assert.equal(parseCartQuantity(-5), null);
    assert.equal(parseCartQuantity(1.5), null);
    assert.equal(parseCartQuantity(100), null);
    assert.equal(parseCartQuantity('100'), null);
    assert.equal(parseCartQuantity(''), null);
    assert.equal(parseCartQuantity(Number.NaN), null);
  });
});

describe('Walidacja zamówień i klucza żądania', () => {
  it('akceptuje poprawne ID zamówienia i klucz idempotencji oraz odrzuca błędne', () => {
    assert.equal(parseOrderId(1), 1);
    assert.equal(parseOrderId('25'), 25);
    assert.equal(parseOrderId(0), null);
    assert.equal(parseOrderId(-2), null);
    assert.equal(parseOrderId('01'), null);
    assert.equal(parseOrderId('abc'), null);

    assert.equal(
      parseIdempotencyKey('550e8400-e29b-41d4-a716-446655440000'),
      '550e8400-e29b-41d4-a716-446655440000'
    );
    assert.equal(parseIdempotencyKey('short'), null);
    assert.equal(parseIdempotencyKey('   '), null);
    assert.equal(parseIdempotencyKey('bad key with spaces'), null);
    assert.equal(parseIdempotencyKey(12345678), null);
  });
});

describe('Walidacja ścieżki powrotu po logowaniu', () => {
  it('przepuszcza wyłącznie znane ścieżki aplikacji i blokuje zewnętrzne URL', () => {
    assert.equal(sanitizeCallbackPath('/basket'), '/basket');
    assert.equal(sanitizeCallbackPath('/product-list/12'), '/product-list/12');
    assert.equal(
      sanitizeCallbackPath('/product-list?type=gpu&sort=newest'),
      '/product-list?type=gpu&sort=newest'
    );
    assert.equal(sanitizeCallbackPath('/catalog/cpu'), '/catalog/cpu');

    assert.equal(sanitizeCallbackPath('https://evil.example/phish'), '/basket');
    assert.equal(sanitizeCallbackPath('//evil.example/basket'), '/basket');
    assert.equal(sanitizeCallbackPath('/\\evil.example'), '/basket');
    assert.equal(sanitizeCallbackPath('/unknown-route'), '/basket');
    assert.equal(sanitizeCallbackPath(undefined), '/basket');
  });
});

describe('Formatowanie kwot w dokładnych groszach', () => {
  it('formatuje liczby całkowite oraz wartości BigInt powyżej zakresu INT4', () => {
    assert.equal(formatPrice(0), '0,00\u00A0zł');
    assert.equal(formatPrice('183611'), '1836,11\u00A0zł');
    assert.equal(
      formatPrice(BigInt('6000000000')),
      '60\u00A0000\u00A0000,00\u00A0zł'
    );
  });
});

describe('Redakcja wrażliwych danych w logach serwera', () => {
  it('usuwa connection stringi, tokeny OAuth, Bearer i cookies z komunikatów', () => {
    const raw =
      'Failed postgresql://app_user:superSecret@ep-123.neon.tech/db?sslmode=verify-full Bearer abc123 gho_SecretToken12345 better-auth.session_token=tok.sig';
    const redacted = redactSensitiveText(raw);

    assert.equal(redacted.includes('superSecret'), false);
    assert.equal(redacted.includes('abc123'), false);
    assert.equal(redacted.includes('gho_SecretToken12345'), false);
    assert.equal(redacted.includes('tok.sig'), false);

    const formatted = formatSafeServerError('testOp', new Error(raw));
    assert.equal(formatted.includes('superSecret'), false);
    assert.equal(formatted.includes('gho_SecretToken12345'), false);
  });
});

describe('Warstwa chroniona koszyka i zamówień bez sesji', () => {
  it('odmawia dostępu do wszystkich operacji bez wywoływania klienta bazy', async () => {
    let prismaCalled = false;
    const fakeGetPrisma = () => {
      prismaCalled = true;
      throw new Error('Prisma nie powinna zostać wywołana bez sesji');
    };

    const cartHandlers = createProtectedCartHandlers({
      getSession: async () => null,
      getPrisma: fakeGetPrisma,
    });
    const orderHandlers = createProtectedOrderHandlers({
      getSession: async () => null,
      getPrisma: fakeGetPrisma,
    });

    const results = await Promise.all([
      cartHandlers.getMyCart(),
      cartHandlers.addProduct(1),
      cartHandlers.setQuantity(1, 2),
      cartHandlers.removeItem(1),
      orderHandlers.checkout('req-key-12345678'),
      orderHandlers.getMyOrders(),
      orderHandlers.getMyOrderById(1),
    ]);

    for (const res of results) {
      assert.equal(res.ok, false);
      if (!res.ok) {
        assert.equal(res.code, 'UNAUTHORIZED');
      }
    }

    assert.equal(prismaCalled, false);
    void (null as unknown as PrismaClient);
  });
});