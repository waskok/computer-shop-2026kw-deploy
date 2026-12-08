import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { betterAuth } from 'better-auth';
import { makeSignature } from 'better-auth/crypto';
import { prismaAdapter } from '@better-auth/prisma-adapter';
import type { PrismaClient } from '../generated/prisma/client';
import { createScriptPrismaClient } from '../prisma-script';
import { computeNameSortKey } from '../sort-key';
import { createProtectedCartHandlers } from '../cart-protected';
import {
  assertConnectedToTestDb,
  assertSafeTestDatabaseUrl,
} from '../test-db-guard';

const TEST_AUTH_SECRET = 'test-secret-0123456789abcdef0123456789abcdef';

async function createSignedSessionHeaders(token: string): Promise<Headers> {
  const signature = await makeSignature(token, TEST_AUTH_SECRET);
  const encoded = encodeURIComponent(`${token}.${signature}`);
  return new Headers({
    cookie: `better-auth.session_token=${encoded}`,
  });
}

describe('Testy integracyjne sesji, kontroli właściciela A/B i koszyka (odrębna baza testowa)', () => {
  const { url: testDatabaseUrl, dbName: testDbName } =
    assertSafeTestDatabaseUrl(
      process.env.DATABASE_URL_TEST,
      process.env.DATABASE_URL
    );

  let prisma: PrismaClient;
  let testAuth: ReturnType<typeof createTestAuth>;

  function createTestAuth(client: PrismaClient) {
    return betterAuth({
      secret: TEST_AUTH_SECRET,
      baseURL: 'http://localhost:3000',
      database: prismaAdapter(client, { provider: 'postgresql' }),
      session: {
        cookieCache: {
          enabled: false,
        },
      },
    });
  }

  function handlersForHeaders(headers: Headers, client: PrismaClient = prisma) {
    const authInstance = client === prisma ? testAuth : createTestAuth(client);
    return createProtectedCartHandlers({
      getSession: () => authInstance.api.getSession({ headers }),
      getPrisma: () => client,
    });
  }

  async function resetAndSeedFixture() {
    await assertConnectedToTestDb(prisma, testDbName);
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "Verification", "Account", "Session", "OrderItem", "Order", "CartItem", "Cart", "User", "Product", "Category" RESTART IDENTITY CASCADE;'
    );

    const category = await prisma.category.create({
      data: { code: 'cpu', name: 'Procesory (CPU)' },
    });

    await prisma.product.createMany({
      data: [
        {
          id: 8001,
          code: 'CARTTST001',
          name: 'Procesor Testowy A',
          nameSortKey: computeNameSortKey('Procesor Testowy A'),
          description: 'Produkt testowy ze stanem 5',
          price: 150000,
          amount: 5,
          date: new Date('2026-10-01T10:00:00.000Z'),
          image: '/images/products/cpu.webp',
          categoryId: category.id,
        },
        {
          id: 8002,
          code: 'CARTTST002',
          name: 'Procesor Ostatnia Sztuka',
          nameSortKey: computeNameSortKey('Procesor Ostatnia Sztuka'),
          description: 'Produkt testowy ze stanem 1',
          price: 250000,
          amount: 1,
          date: new Date('2026-10-02T10:00:00.000Z'),
          image: '/images/products/cpu.webp',
          categoryId: category.id,
        },
        {
          id: 8003,
          code: 'CARTTST003',
          name: 'Procesor Niedostępny',
          nameSortKey: computeNameSortKey('Procesor Niedostępny'),
          description: 'Produkt testowy ze stanem 0',
          price: 99000,
          amount: 0,
          date: new Date('2026-10-03T10:00:00.000Z'),
          image: '/images/products/cpu.webp',
          categoryId: category.id,
        },
        {
          id: 8004,
          code: 'CARTTST004',
          name: 'Procesor Duży Stan',
          nameSortKey: computeNameSortKey('Procesor Duży Stan'),
          description: 'Produkt testowy ze stanem 150 do testu limitu 99',
          price: 12000,
          amount: 150,
          date: new Date('2026-10-04T10:00:00.000Z'),
          image: '/images/products/cpu.webp',
          categoryId: category.id,
        },
      ],
    });

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.user.createMany({
      data: [
        {
          id: 'test-user-a',
          name: 'Użytkownik A',
          email: 'user.a@test.local',
          emailVerified: true,
        },
        {
          id: 'test-user-b',
          name: 'Użytkownik B',
          email: 'user.b@test.local',
          emailVerified: true,
        },
      ],
    });

    await prisma.session.createMany({
      data: [
        {
          id: 'sess-a-1',
          token: 'token-user-a-valid-1',
          userId: 'test-user-a',
          expiresAt,
        },
        {
          id: 'sess-b-1',
          token: 'token-user-b-valid-1',
          userId: 'test-user-b',
          expiresAt,
        },
      ],
    });

    const [headersA, headersB] = await Promise.all([
      createSignedSessionHeaders('token-user-a-valid-1'),
      createSignedSessionHeaders('token-user-b-valid-1'),
    ]);

    return { headersA, headersB };
  }

  before(async () => {
    prisma = createScriptPrismaClient(testDatabaseUrl);
    await assertConnectedToTestDb(prisma, testDbName);

    await prisma.$executeRawUnsafe('DROP SCHEMA public CASCADE;');
    await prisma.$executeRawUnsafe('CREATE SCHEMA public;');

    const prismaCliPath = path.join(
      process.cwd(),
      'node_modules',
      'prisma',
      'build',
      'index.js'
    );

    execFileSync(process.execPath, [prismaCliPath, 'migrate', 'deploy'], {
      env: { ...process.env, DATABASE_URL: testDatabaseUrl },
      stdio: 'pipe',
    });

    testAuth = createTestAuth(prisma);
  });

  after(async () => {
    if (prisma) {
      await prisma.$disconnect();
    }
  });

  it('zwraca pusty koszyk bez tworzenia rekordu, obsługuje dodanie/zmianę/usunięcie i liczy sumę z ceny serwerowej', async () => {
    const { headersA } = await resetAndSeedFixture();
    const cartA = handlersForHeaders(headersA);

    const empty = await cartA.getMyCart();
    assert.equal(empty.ok, true);
    if (empty.ok) {
      assert.deepStrictEqual(empty.cart.items, []);
      assert.equal(empty.cart.totalPrice, '0');
    }
    assert.equal(await prisma.cart.count(), 0);

    const add1 = await cartA.addProduct(8001);
    assert.equal(add1.ok, true);
    assert.equal(await prisma.cart.count(), 1);

    const add2 = await cartA.addProduct(8001);
    assert.equal(add2.ok, true);
    if (add2.ok) {
      assert.equal(add2.cart.items.length, 1);
      assert.equal(add2.cart.items[0].quantity, 2);
      assert.equal(add2.cart.totalPrice, '300000');
    }

    const itemId = add2.ok ? add2.cart.items[0].id : -1;

    await prisma.product.update({
      where: { id: 8001 },
      data: { price: 175000 },
    });

    const refreshed = await cartA.getMyCart();
    assert.equal(refreshed.ok, true);
    if (refreshed.ok) {
      assert.equal(refreshed.cart.items[0].unitPrice, 175000);
      assert.equal(refreshed.cart.totalPrice, '350000');
    }

    const setRes = await cartA.setQuantity(itemId, 4);
    assert.equal(setRes.ok, true);
    if (setRes.ok) {
      assert.equal(setRes.cart.items[0].quantity, 4);
      assert.equal(setRes.cart.totalPrice, '700000');
    }

    const productAfter = await prisma.product.findUniqueOrThrow({
      where: { id: 8001 },
    });
    assert.equal(productAfter.amount, 5);

    const delRes = await cartA.removeItem(itemId);
    assert.equal(delRes.ok, true);
    if (delRes.ok) {
      assert.equal(delRes.cart.items.length, 0);
      assert.equal(delRes.cart.totalPrice, '0');
    }
  });

  it('odrzuca błędne dane i obsługuje spadek stanu magazynowego istniejącej pozycji', async () => {
    const { headersA } = await resetAndSeedFixture();
    const cartA = handlersForHeaders(headersA);

    const unavail = await cartA.addProduct(8003);
    assert.equal(unavail.ok, false);
    if (!unavail.ok) assert.equal(unavail.code, 'OUT_OF_STOCK');

    const missing = await cartA.addProduct(999999);
    assert.equal(missing.ok, false);
    if (!missing.ok) assert.equal(missing.code, 'PRODUCT_NOT_FOUND');

    const badId = await cartA.addProduct(-5);
    assert.equal(badId.ok, false);
    if (!badId.ok) assert.equal(badId.code, 'INVALID_PRODUCT_ID');

    assert.equal(await prisma.cart.count(), 0);

    const added = await cartA.addProduct(8001);
    assert.equal(added.ok, true);
    const itemId = added.ok ? added.cart.items[0].id : -1;

    await cartA.setQuantity(itemId, 3);

    for (const invalidQty of [0, -1, 1.5, 100, Number.NaN, 'abc']) {
      const res = await cartA.setQuantity(itemId, invalidQty);
      assert.equal(res.ok, false);
      if (!res.ok) assert.equal(res.code, 'INVALID_QUANTITY');
    }

    const tooMany = await cartA.setQuantity(itemId, 6);
    assert.equal(tooMany.ok, false);
    if (!tooMany.ok) assert.equal(tooMany.code, 'INSUFFICIENT_STOCK');

    await prisma.product.update({ where: { id: 8001 }, data: { amount: 2 } });

    const afterDrop = await cartA.getMyCart();
    assert.equal(afterDrop.ok, true);
    if (afterDrop.ok) {
      assert.equal(afterDrop.cart.hasStockIssues, true);
      assert.equal(afterDrop.cart.items[0].exceedsStock, true);
      assert.equal(afterDrop.cart.items[0].availableAmount, 2);
    }

    const corrected = await cartA.setQuantity(itemId, 2);
    assert.equal(corrected.ok, true);
    if (corrected.ok) {
      assert.equal(corrected.cart.hasStockIssues, false);
      assert.equal(corrected.cart.items[0].quantity, 2);
    }
  });

  it('izoluje użytkowników A i B: podmiana ID pozycji B nie daje odczytu ani zapisu danych B', async () => {
    const { headersA, headersB } = await resetAndSeedFixture();
    const cartA = handlersForHeaders(headersA);
    const cartB = handlersForHeaders(headersB);

    const addA = await cartA.addProduct(8001);
    assert.equal(addA.ok, true);

    const addB = await cartB.addProduct(8002);
    assert.equal(addB.ok, true);
    const itemIdB = addB.ok ? addB.cart.items[0].id : -1;

    const readA = await cartA.getMyCart();
    assert.equal(readA.ok, true);
    if (readA.ok) {
      assert.equal(readA.cart.items.length, 1);
      assert.equal(readA.cart.items[0].productId, 8001);
    }

    const attackSet = await cartA.setQuantity(itemIdB, 1);
    const missingSet = await cartA.setQuantity(999999, 1);
    assert.equal(attackSet.ok, false);
    assert.equal(missingSet.ok, false);
    if (!attackSet.ok && !missingSet.ok) {
      assert.equal(attackSet.code, 'NOT_FOUND');
      assert.equal(attackSet.message, missingSet.message);
    }

    const attackDel = await cartA.removeItem(itemIdB);
    const missingDel = await cartA.removeItem(999999);
    assert.equal(attackDel.ok, false);
    assert.equal(missingDel.ok, false);
    if (!attackDel.ok && !missingDel.ok) {
      assert.equal(attackDel.code, 'NOT_FOUND');
      assert.equal(attackDel.message, missingDel.message);
    }

    const bInDb = await prisma.cartItem.findUnique({ where: { id: itemIdB } });
    assert.ok(bInDb);
    assert.equal(bInDb.quantity, 1);
  });

  it('odrzuca brak sesji, fałszywy cookie, wygasłą sesję oraz sesję unieważnioną w bazie i zachowuje koszyk po ponownym logowaniu', async () => {
    const { headersA } = await resetAndSeedFixture();
    const cartA = handlersForHeaders(headersA);

    const added = await cartA.addProduct(8001);
    assert.equal(added.ok, true);
    const itemId = added.ok ? added.cart.items[0].id : -1;

    const noCookie = handlersForHeaders(new Headers());
    const noCookieRes = await noCookie.addProduct(8001);
    assert.equal(noCookieRes.ok, false);
    if (!noCookieRes.ok) assert.equal(noCookieRes.code, 'UNAUTHORIZED');

    const forgedHeaders = new Headers({
      cookie: 'better-auth.session_token=token-user-a-valid-1.fakesignature',
    });
    const forged = handlersForHeaders(forgedHeaders);
    const forgedRes = await forged.setQuantity(itemId, 3);
    assert.equal(forgedRes.ok, false);
    if (!forgedRes.ok) assert.equal(forgedRes.code, 'UNAUTHORIZED');

    await prisma.session.create({
      data: {
        id: 'sess-a-expired',
        token: 'token-user-a-expired',
        userId: 'test-user-a',
        expiresAt: new Date(Date.now() - 60_000),
      },
    });
    const expiredHeaders = await createSignedSessionHeaders(
      'token-user-a-expired'
    );
    const expired = handlersForHeaders(expiredHeaders);
    const expiredRes = await expired.removeItem(itemId);
    assert.equal(expiredRes.ok, false);
    if (!expiredRes.ok) assert.equal(expiredRes.code, 'UNAUTHORIZED');

    await prisma.session.delete({ where: { id: 'sess-a-1' } });
    const afterRevokeRes = await cartA.getMyCart();
    assert.equal(afterRevokeRes.ok, false);
    if (!afterRevokeRes.ok) assert.equal(afterRevokeRes.code, 'UNAUTHORIZED');

    const afterRevokeMut = await cartA.addProduct(8001);
    assert.equal(afterRevokeMut.ok, false);
    if (!afterRevokeMut.ok) assert.equal(afterRevokeMut.code, 'UNAUTHORIZED');

    await prisma.session.create({
      data: {
        id: 'sess-a-2',
        token: 'token-user-a-relogin',
        userId: 'test-user-a',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    const reloginHeaders = await createSignedSessionHeaders(
      'token-user-a-relogin'
    );
    const reloginCart = await handlersForHeaders(reloginHeaders).getMyCart();
    assert.equal(reloginCart.ok, true);
    if (reloginCart.ok) {
      assert.equal(reloginCart.cart.items.length, 1);
      assert.equal(reloginCart.cart.items[0].productId, 8001);
      assert.equal(reloginCart.cart.items[0].quantity, 1);
    }
  });

  it('wykonuje atomowo równoległe addProduct (+2 przy stanie 5, +1 przy stanie 1 i limicie 99) oraz wymusza SQL CHECK 0/100', async () => {
    const { headersA } = await resetAndSeedFixture();

    const client1 = createScriptPrismaClient(testDatabaseUrl);
    const client2 = createScriptPrismaClient(testDatabaseUrl);

    try {
      await Promise.all([
        assertConnectedToTestDb(client1, testDbName),
        assertConnectedToTestDb(client2, testDbName),
      ]);

      const h1 = handlersForHeaders(headersA, client1);
      const h2 = handlersForHeaders(headersA, client2);

      const [r1, r2] = await Promise.all([
        h1.addProduct(8001),
        h2.addProduct(8001),
      ]);
      assert.equal(r1.ok, true);
      assert.equal(r2.ok, true);

      const rows8001 = await prisma.cartItem.findMany({
        where: { productId: 8001 },
      });
      assert.equal(rows8001.length, 1);
      assert.equal(rows8001[0].quantity, 2);

      const [o1, o2] = await Promise.all([
        h1.addProduct(8002),
        h2.addProduct(8002),
      ]);
      assert.equal([o1, o2].filter((r) => r.ok).length, 1);
      assert.equal([o1, o2].filter((r) => !r.ok).length, 1);

      const rows8002 = await prisma.cartItem.findMany({
        where: { productId: 8002 },
      });
      assert.equal(rows8002.length, 1);
      assert.equal(rows8002[0].quantity, 1);

      const cartRow = await prisma.cart.findUniqueOrThrow({
        where: { userId: 'test-user-a' },
      });
      await prisma.cartItem.create({
        data: { cartId: cartRow.id, productId: 8004, quantity: 98 },
      });

      const [l1, l2] = await Promise.all([
        h1.addProduct(8004),
        h2.addProduct(8004),
      ]);
      assert.equal([l1, l2].filter((r) => r.ok).length, 1);
      assert.equal([l1, l2].filter((r) => !r.ok).length, 1);

      const row8004 = await prisma.cartItem.findUniqueOrThrow({
        where: {
          cartId_productId: { cartId: cartRow.id, productId: 8004 },
        },
      });
      assert.equal(row8004.quantity, 99);

      await assert.rejects(() =>
        prisma.cartItem.create({
          data: { cartId: cartRow.id, productId: 8003, quantity: 0 },
        })
      );
      await assert.rejects(() =>
        prisma.cartItem.create({
          data: { cartId: cartRow.id, productId: 8003, quantity: 100 },
        })
      );
    } finally {
      await Promise.all([client1.$disconnect(), client2.$disconnect()]);
    }
  });

  it('rzuca błąd przy niedostępnej bazie zamiast zwracać pusty koszyk', async () => {
    const brokenClient = createScriptPrismaClient(
      'postgresql://user:wrong@127.0.0.1:1/nonexistent_test?connect_timeout=1'
    );
    const brokenHandlers = createProtectedCartHandlers({
      getSession: async () => ({
        user: {
          id: 'test-user-a',
          name: 'Użytkownik A',
          email: 'user.a@test.local',
        },
      }),
      getPrisma: () => brokenClient,
    });

    try {
      await assert.rejects(() => brokenHandlers.getMyCart());
    } finally {
      await brokenClient.$disconnect();
    }
  });
});