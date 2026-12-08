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
import { createProtectedOrderHandlers } from '../orders-protected';
import {
  assertConnectedToTestDb,
  assertSafeTestDatabaseUrl,
} from '../test-db-guard';

const TEST_AUTH_SECRET = 'ext-test-secret-0123456789abcdef0123456789abcd';

async function createSignedHeaders(token: string): Promise<Headers> {
  const signature = await makeSignature(token, TEST_AUTH_SECRET);
  return new Headers({
    cookie: `better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}`,
  });
}

describe('Testy integracyjne rozszerzeń 1–4 Lab 09 (odrębna baza testowa)', () => {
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

  function createCartFor(headers: Headers, client: PrismaClient = prisma) {
    const authInstance = client === prisma ? testAuth : createTestAuth(client);
    return createProtectedCartHandlers({
      getSession: () => authInstance.api.getSession({ headers }),
      getPrisma: () => client,
    });
  }

  function createOrdersFor(headers: Headers, client: PrismaClient = prisma) {
    const authInstance = client === prisma ? testAuth : createTestAuth(client);
    return createProtectedOrderHandlers({
      getSession: () => authInstance.api.getSession({ headers }),
      getPrisma: () => client,
    });
  }

  async function resetFixture() {
    await assertConnectedToTestDb(prisma, testDbName);
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "Verification", "Account", "Session", "OrderItem", "Order", "CartItem", "Cart", "User", "Product", "Category" RESTART IDENTITY CASCADE;'
    );

    const category = await prisma.category.create({
      data: { code: 'gpu', name: 'Karty graficzne (GPU)' },
    });

    await prisma.product.createMany({
      data: [
        {
          id: 8101,
          code: 'EXTPROD001',
          name: 'Karta Graficzna Ostatnia',
          nameSortKey: computeNameSortKey('Karta Graficzna Ostatnia'),
          description: 'Produkt do testu ostatniej sztuki w checkoucie',
          price: 350000,
          amount: 1,
          date: new Date('2026-11-01T10:00:00.000Z'),
          image: '/images/products/gpu.webp',
          categoryId: category.id,
        },
        {
          id: 8102,
          code: 'EXTPROD002',
          name: 'Karta Graficzna Droga',
          nameSortKey: computeNameSortKey('Karta Graficzna Droga'),
          description: 'Produkt o wysokiej cenie (BigInt > INT4 max)',
          price: 2000000000,
          amount: 10,
          date: new Date('2026-11-02T10:00:00.000Z'),
          image: '/images/products/gpu.webp',
          categoryId: category.id,
        },
        {
          id: 8103,
          code: 'EXTPROD003',
          name: 'Karta Do Testu Współbieżności',
          nameSortKey: computeNameSortKey('Karta Do Testu Współbieżności'),
          description: 'Produkt ze stanem 10 do testu setQuantity/removeItem',
          price: 120000,
          amount: 10,
          date: new Date('2026-11-03T10:00:00.000Z'),
          image: '/images/products/gpu.webp',
          categoryId: category.id,
        },
      ],
    });

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.user.createMany({
      data: [
        {
          id: 'ext-user-a',
          name: 'Użytkownik A',
          email: 'ext.a@test.local',
          emailVerified: true,
        },
        {
          id: 'ext-user-b',
          name: 'Użytkownik B',
          email: 'ext.b@test.local',
          emailVerified: true,
        },
      ],
    });

    await prisma.session.createMany({
      data: [
        {
          id: 'ext-sess-a-dev1',
          token: 'ext-token-a-device-1',
          userId: 'ext-user-a',
          expiresAt,
        },
        {
          id: 'ext-sess-a-dev2',
          token: 'ext-token-a-device-2',
          userId: 'ext-user-a',
          expiresAt,
        },
        {
          id: 'ext-sess-b-dev1',
          token: 'ext-token-b-device-1',
          userId: 'ext-user-b',
          expiresAt,
        },
      ],
    });

    const [headersA1, headersA2, headersB] = await Promise.all([
      createSignedHeaders('ext-token-a-device-1'),
      createSignedHeaders('ext-token-a-device-2'),
      createSignedHeaders('ext-token-b-device-1'),
    ]);

    return { headersA1, headersA2, headersB };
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

  it('Rozszerzenie 1: checkout transakcyjny z BigInt, idempotencją (sekwencyjną i równoległą) oraz wyścigiem dwóch użytkowników o ostatnią sztukę', async () => {
    const { headersA1, headersB } = await resetFixture();

    const cartA = createCartFor(headersA1);
    const ordersA = createOrdersFor(headersA1);

    const addedBig = await cartA.addProduct(8102);
    assert.equal(addedBig.ok, true);
    const bigItemId = addedBig.ok ? addedBig.cart.items[0].id : -1;
    await cartA.setQuantity(bigItemId, 3);

    const reqKey = 'idem-key-bigint-0001';
    const client1 = createScriptPrismaClient(testDatabaseUrl);
    const client2 = createScriptPrismaClient(testDatabaseUrl);

    try {
      await Promise.all([
        assertConnectedToTestDb(client1, testDbName),
        assertConnectedToTestDb(client2, testDbName),
      ]);

      const [c1, c2] = await Promise.all([
        createOrdersFor(headersA1, client1).checkout(reqKey),
        createOrdersFor(headersA1, client2).checkout(reqKey),
      ]);

      assert.equal(c1.ok, true);
      assert.equal(c2.ok, true);
      if (c1.ok && c2.ok) {
        assert.equal(c1.order.id, c2.order.id);
        assert.equal(c1.order.orderNumber, c2.order.orderNumber);
        assert.equal(c1.order.totalPrice, '6000000000');
      }

      const replay = await ordersA.checkout(reqKey);
      assert.equal(replay.ok, true);
      if (replay.ok && c1.ok) {
        assert.equal(replay.idempotentReplay, true);
        assert.equal(replay.order.id, c1.order.id);
      }

      assert.equal(await prisma.order.count({ where: { userId: 'ext-user-a' } }), 1);

      const prod8102 = await prisma.product.findUniqueOrThrow({ where: { id: 8102 } });
      assert.equal(prod8102.amount, 7);

      const cartAfterCheckout = await cartA.getMyCart();
      assert.equal(cartAfterCheckout.ok, true);
      if (cartAfterCheckout.ok) {
        assert.equal(cartAfterCheckout.cart.items.length, 0);
      }

      await createCartFor(headersA1).addProduct(8101);
      await createCartFor(headersB).addProduct(8101);

      const [buyA, buyB] = await Promise.all([
        createOrdersFor(headersA1, client1).checkout('race-last-item-a'),
        createOrdersFor(headersB, client2).checkout('race-last-item-b'),
      ]);

      const winners = [buyA, buyB].filter((r) => r.ok);
      const losers = [buyA, buyB].filter((r) => !r.ok);
      assert.equal(winners.length, 1);
      assert.equal(losers.length, 1);

      const prod8101 = await prisma.product.findUniqueOrThrow({ where: { id: 8101 } });
      assert.equal(prod8101.amount, 0);

      if (!buyB.ok) {
        assert.equal(buyB.code, 'INSUFFICIENT_STOCK');
        const cartBStillHasItem = await createCartFor(headersB).getMyCart();
        assert.equal(cartBStillHasItem.ok, true);
        if (cartBStillHasItem.ok) {
          assert.equal(cartBStillHasItem.cart.items.length, 1);
        }
      } else if (!buyA.ok) {
        assert.equal(buyA.code, 'INSUFFICIENT_STOCK');
        const cartAStillHasItem = await createCartFor(headersA1).getMyCart();
        assert.equal(cartAStillHasItem.ok, true);
        if (cartAStillHasItem.ok) {
          assert.equal(cartAStillHasItem.cart.items.length, 1);
        }
      }
    } finally {
      await Promise.all([client1.$disconnect(), client2.$disconnect()]);
    }
  });

  it('Rozszerzenie 2: historia użytkownika izoluje A i B oraz zachowuje snapshot po zmianie ceny/nazwy i usunięciu produktu (SetNull)', async () => {
    const { headersA1, headersB } = await resetFixture();

    await createCartFor(headersA1).addProduct(8101);
    const checkoutA = await createOrdersFor(headersA1).checkout('hist-order-a1');
    assert.equal(checkoutA.ok, true);
    const orderIdA = checkoutA.ok ? checkoutA.order.id : -1;

    await createCartFor(headersB).addProduct(8102);
    const checkoutB = await createOrdersFor(headersB).checkout('hist-order-b1');
    assert.equal(checkoutB.ok, true);
    const orderIdB = checkoutB.ok ? checkoutB.order.id : -1;

    const listA = await createOrdersFor(headersA1).getMyOrders();
    assert.equal(listA.ok, true);
    if (listA.ok) {
      assert.equal(listA.orders.length, 1);
      assert.equal(listA.orders[0].id, orderIdA);
    }

    const crossAccess = await createOrdersFor(headersA1).getMyOrderById(orderIdB);
    assert.equal(crossAccess.ok, false);
    if (!crossAccess.ok) {
      assert.equal(crossAccess.code, 'NOT_FOUND');
    }

    await prisma.product.update({
      where: { id: 8101 },
      data: { name: 'Zmieniona Nazwa GPU', price: 999999 },
    });

    const afterUpdate = await createOrdersFor(headersA1).getMyOrderById(orderIdA);
    assert.equal(afterUpdate.ok, true);
    if (afterUpdate.ok) {
      assert.equal(afterUpdate.order.totalPrice, '350000');
      assert.equal(afterUpdate.order.items[0].productName, 'Karta Graficzna Ostatnia');
      assert.equal(afterUpdate.order.items[0].productCode, 'EXTPROD001');
      assert.equal(afterUpdate.order.items[0].unitPrice, 350000);
    }

    await prisma.product.delete({ where: { id: 8101 } });

    const afterDelete = await createOrdersFor(headersA1).getMyOrderById(orderIdA);
    assert.equal(afterDelete.ok, true);
    if (afterDelete.ok) {
      assert.equal(afterDelete.order.items[0].productId, null);
      assert.equal(afterDelete.order.items[0].productName, 'Karta Graficzna Ostatnia');
      assert.equal(afterDelete.order.items[0].productCode, 'EXTPROD001');
      assert.equal(afterDelete.order.items[0].unitPrice, 350000);
      assert.equal(afterDelete.order.totalPrice, '350000');
    }
  });

  it('Rozszerzenie 3: porównuje wylogowanie jednej sesji vs unieważnienie wszystkich sesji użytkownika na dwóch urządzeniach', async () => {
    const { headersA1, headersA2 } = await resetFixture();

    const both1 = await createCartFor(headersA1).getMyCart();
    const both2 = await createCartFor(headersA2).getMyCart();
    assert.equal(both1.ok, true);
    assert.equal(both2.ok, true);

    await testAuth.api.signOut({ headers: headersA1 });

    const dev1AfterSingle = await createCartFor(headersA1).getMyCart();
    const dev2AfterSingle = await createCartFor(headersA2).getMyCart();
    assert.equal(dev1AfterSingle.ok, false);
    if (!dev1AfterSingle.ok) assert.equal(dev1AfterSingle.code, 'UNAUTHORIZED');
    assert.equal(dev2AfterSingle.ok, true);

    await prisma.session.create({
      data: {
        id: 'ext-sess-a-dev3',
        token: 'ext-token-a-device-3',
        userId: 'ext-user-a',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    const headersA3 = await createSignedHeaders('ext-token-a-device-3');
    assert.equal((await createCartFor(headersA3).getMyCart()).ok, true);

    await testAuth.api.revokeSessions({ headers: headersA2 });

    const dev2AfterAll = await createCartFor(headersA2).addProduct(8103);
    const dev3AfterAll = await createCartFor(headersA3).addProduct(8103);
    assert.equal(dev2AfterAll.ok, false);
    assert.equal(dev3AfterAll.ok, false);
    if (!dev2AfterAll.ok) assert.equal(dev2AfterAll.code, 'UNAUTHORIZED');
    if (!dev3AfterAll.ok) assert.equal(dev3AfterAll.code, 'UNAUTHORIZED');

    assert.equal(
      await prisma.session.count({ where: { userId: 'ext-user-a' } }),
      0
    );
  });

  it('Rozszerzenie 4: równoległe setQuantity/setQuantity oraz setQuantity/removeItem z dwóch sesji tego samego użytkownika', async () => {
    const { headersA1, headersA2 } = await resetFixture();

    const client1 = createScriptPrismaClient(testDatabaseUrl);
    const client2 = createScriptPrismaClient(testDatabaseUrl);

    try {
      await Promise.all([
        assertConnectedToTestDb(client1, testDbName),
        assertConnectedToTestDb(client2, testDbName),
      ]);

      const cartDev1 = createCartFor(headersA1, client1);
      const cartDev2 = createCartFor(headersA2, client2);

      const added = await cartDev1.addProduct(8103);
      assert.equal(added.ok, true);
      const itemId = added.ok ? added.cart.items[0].id : -1;

      const [set1, set2] = await Promise.all([
        cartDev1.setQuantity(itemId, 2),
        cartDev2.setQuantity(itemId, 4),
      ]);
      assert.equal(set1.ok, true);
      assert.equal(set2.ok, true);

      const itemsAfterSetRace = await prisma.cartItem.findMany({
        where: { productId: 8103 },
      });
      assert.equal(itemsAfterSetRace.length, 1);
      assert.ok(
        itemsAfterSetRace[0].quantity === 2 || itemsAfterSetRace[0].quantity === 4
      );

      for (let round = 1; round <= 3; round++) {
        const roundAdd = await cartDev1.addProduct(8103);
        assert.equal(roundAdd.ok, true);
        const roundItemId = roundAdd.ok
          ? roundAdd.cart.items.find((i) => i.productId === 8103)?.id ?? -1
          : -1;

        const [setRace, removeRace] = await Promise.all([
          cartDev1.setQuantity(roundItemId, 3),
          cartDev2.removeItem(roundItemId),
        ]);

        assert.equal(removeRace.ok, true);
        if (!setRace.ok) {
          assert.equal(setRace.code, 'NOT_FOUND');
        }

        const remaining = await prisma.cartItem.count({
          where: { id: roundItemId },
        });
        assert.equal(remaining, 0);
      }
    } finally {
      await Promise.all([client1.$disconnect(), client2.$disconnect()]);
    }
  });
});