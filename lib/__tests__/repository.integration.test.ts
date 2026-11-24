import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { PrismaClient } from '../generated/prisma/client';
import { createScriptPrismaClient } from '../prisma-script';
import { createPrismaProductRepository } from '../prisma-repository';
import { createRepository } from '../repository';
import { computeNameSortKey } from '../sort-key';
import { validateProductsCatalog } from '../validator';
import {
  seedCatalog,
  seedDemoCart,
  seedDemoOrders,
} from '../../prisma/seed';
import { updateProductAmount } from '../../scripts/update-stock';
import type { Product } from '@/types/product';

function assertSafeTestDatabaseUrl(
  testUrl: string | undefined,
  devUrl: string | undefined
): { url: string; dbName: string } {
  if (!testUrl) {
    throw new Error(
      'Brak zmiennej DATABASE_URL_TEST. Ustaw odrębną lokalną bazę testową w .env (np. computer_shop_test).'
    );
  }

  if (devUrl && testUrl === devUrl) {
    throw new Error(
      'DATABASE_URL_TEST nie może wskazywać tej samej bazy co DATABASE_URL.'
    );
  }

  const parsed = new URL(testUrl);
  const allowedHosts = new Set(['localhost', '127.0.0.1']);
  if (!allowedHosts.has(parsed.hostname)) {
    throw new Error(
      `Testy integracyjne mogą działać wyłącznie na lokalnej bazie (otrzymano host: ${parsed.hostname}).`
    );
  }

  const dbName = parsed.pathname.replace(/^\//, '');
  if (!dbName || !dbName.endsWith('_test')) {
    throw new Error(
      `Nazwa bazy testowej musi kończyć się na "_test" (otrzymano: "${dbName}").`
    );
  }

  return { url: testUrl, dbName };
}

async function assertConnectedToTestDb(
  prisma: PrismaClient,
  expectedDbName: string
): Promise<void> {
  const rows = await prisma.$queryRaw<Array<{ current_database: string }>>`
    SELECT current_database()
  `;
  const currentDb = rows[0]?.current_database;
  if (currentDb !== expectedDbName) {
    throw new Error(
      `Połączono z bazą "${String(currentDb)}", a oczekiwano bazy testowej "${expectedDbName}". Przerywam przed czyszczeniem.`
    );
  }
}

async function resetTestDatabaseTables(
  prisma: PrismaClient,
  expectedDbName: string
): Promise<void> {
  await assertConnectedToTestDb(prisma, expectedDbName);
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "OrderItem", "Order", "CartItem", "Cart", "User", "Product", "Category" RESTART IDENTITY CASCADE;'
  );
}

const rawJsonData: unknown = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'data', 'products.json'), 'utf-8')
);
const jsonCatalog: Product[] = validateProductsCatalog(rawJsonData);

describe('Testy integracyjne PostgreSQL + Prisma (odrębna baza testowa)', () => {
  const { url: testDatabaseUrl, dbName: testDbName } =
    assertSafeTestDatabaseUrl(
      process.env.DATABASE_URL_TEST,
      process.env.DATABASE_URL
    );

  let prisma: PrismaClient;

  before(async () => {
    prisma = createScriptPrismaClient(testDatabaseUrl);
    await assertConnectedToTestDb(prisma, testDbName);

    // Scenariusz 1 z Tabeli 8.1: wyczyść schemat public w bazie testowej
    // i odtwórz całą strukturę + ograniczenia wyłącznie z historii migracji.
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
      env: {
        ...process.env,
        DATABASE_URL: testDatabaseUrl,
      },
      stdio: 'pipe',
    });
  });

  after(async () => {
    if (prisma) {
      await prisma.$disconnect();
    }
  });

  it('odtworzył schemat, ograniczenia CHECK oraz COLLATE "C" z samej historii migracji', async () => {
    const constraints = await prisma.$queryRaw<Array<{ conname: string }>>`
      SELECT conname
      FROM pg_constraint
      WHERE conrelid = '"Product"'::regclass
    `;
    const names = new Set(constraints.map((c) => c.conname));

    assert.ok(names.has('product_id_positive'));
    assert.ok(names.has('product_price_nonnegative'));
    assert.ok(names.has('product_amount_nonnegative'));
    assert.ok(names.has('product_name_nonempty'));
    assert.ok(names.has('product_code_format'));

    const collationRows = await prisma.$queryRaw<
      Array<{ collation_name: string | null }>
    >`
      SELECT collation_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'Product'
        AND column_name = 'nameSortKey'
    `;
    assert.equal(collationRows[0]?.collation_name, 'C');
  });

  it('dwukrotny seed zapisuje 4 kategorie i 100 produktów bez duplikatów i ze stabilnymi wartościami', async () => {
    await resetTestDatabaseTables(prisma, testDbName);

    const first = await seedCatalog(prisma, rawJsonData);
    assert.deepStrictEqual(first, { categoriesCount: 4, productsCount: 100 });

    const sampleBefore = await prisma.product.findUniqueOrThrow({
      where: { id: 1 },
      include: { category: true },
    });

    const second = await seedCatalog(prisma, rawJsonData);
    assert.deepStrictEqual(second, { categoriesCount: 4, productsCount: 100 });

    const sampleAfter = await prisma.product.findUniqueOrThrow({
      where: { id: 1 },
      include: { category: true },
    });

    assert.equal(sampleAfter.id, sampleBefore.id);
    assert.equal(sampleAfter.code, sampleBefore.code);
    assert.equal(sampleAfter.price, sampleBefore.price);
    assert.equal(sampleAfter.amount, sampleBefore.amount);
    assert.equal(sampleAfter.date.toISOString(), sampleBefore.date.toISOString());
    assert.equal(sampleAfter.category.code, sampleBefore.category.code);
  });

  it('zwraca identyczną kolejność w adapterze Prisma i JSON dla zestawu testowego z Lab 06 oraz milisekund', async () => {
    await resetTestDatabaseTables(prisma, testDbName);

    const base: Product = {
      id: 1,
      code: 'FIX0000001',
      name: 'alfa',
      type: 'cpu',
      price: 12345,
      amount: 5,
      description: 'Opis testowy',
      date: '2026-10-01T10:00:00.456Z',
      image: '/images/products/cpu.webp',
    };

    const fixture: Product[] = [
      { ...base, id: 2, code: 'FIX0000002', name: 'ALFA', date: '2026-10-01T10:00:00.123Z' },
      { ...base, id: 1, code: 'FIX0000001', name: 'alfa', date: '2026-10-01T10:00:00.456Z' },
      { ...base, id: 3, code: 'FIX0000003', name: 'Beta', date: '2026-10-01T10:00:00.456Z', amount: 0 },
      { ...base, id: 4, code: 'FIX0000004', name: 'Zeta', date: '2026-09-15T08:30:00.789Z' },
      { ...base, id: 5, code: 'FIX0000005', name: 'Alfa', date: '2026-11-01T12:00:00.005Z' },
      { ...base, id: 6, code: 'FIX0000006', name: 'Łącznik', date: '2026-11-01T12:00:00.005Z' },
      { ...base, id: 7, code: 'FIX0000007', name: 'Ą', date: '2026-08-01T00:00:00.001Z' },
      { ...base, id: 8, code: 'FIX0000008', name: 'A\u0328', date: '2026-08-01T00:00:00.001Z' },
    ];

    await seedCatalog(prisma, fixture);

    const prismaRepo = createPrismaProductRepository(prisma);
    const jsonRepo = createRepository(fixture);

    const [prismaByName, jsonByName] = await Promise.all([
      prismaRepo.getProducts({ sort: 'name' }),
      jsonRepo.getProducts({ sort: 'name' }),
    ]);

    assert.deepStrictEqual(
      prismaByName.map((p) => p.id),
      [1, 2, 5, 3, 4, 7, 8, 6]
    );
    assert.deepStrictEqual(prismaByName, jsonByName);

    const [prismaByNewest, jsonByNewest] = await Promise.all([
      prismaRepo.getProducts({ sort: 'newest' }),
      jsonRepo.getProducts({ sort: 'newest' }),
    ]);

    assert.deepStrictEqual(
      prismaByNewest.map((p) => p.id),
      [5, 6, 1, 3, 2, 4, 7, 8]
    );
    assert.deepStrictEqual(prismaByNewest, jsonByNewest);

    // Stan zero i milisekundy zachowane w getProductById
    const zeroStock = await prismaRepo.getProductById(3);
    assert.equal(zeroStock?.amount, 0);
    assert.equal(zeroStock?.date, '2026-10-01T10:00:00.456Z');
    assert.equal('nameSortKey' in (zeroStock ?? {}), false);
  });

  it('łączy filtry, zachowuje identyczną kolejność na pełnych 100 produktach i odrzuca błędne ID bez błędu ORM', async () => {
    await resetTestDatabaseTables(prisma, testDbName);
    await seedCatalog(prisma, rawJsonData);

    const prismaRepo = createPrismaProductRepository(prisma);
    const jsonRepo = createRepository(jsonCatalog);

    const criteriaList = [
      { sort: 'name' as const },
      { sort: 'newest' as const },
      { type: 'gpu' as const, stock: 'available' as const, sort: 'newest' as const },
      { stock: 'unavailable' as const, sort: 'name' as const },
      { type: 'disk' as const, stock: 'unavailable' as const, sort: 'name' as const },
    ];

    for (const criteria of criteriaList) {
      const [fromDb, fromJson] = await Promise.all([
        prismaRepo.getProducts(criteria),
        jsonRepo.getProducts(criteria),
      ]);
      assert.deepStrictEqual(fromDb, fromJson);
    }

    assert.equal(await prismaRepo.getProductById(99999), null);
    assert.equal(await prismaRepo.getProductById(0), null);
    assert.equal(await prismaRepo.getProductById(-5), null);
    assert.equal(await prismaRepo.getProductById(2147483648), null);
    assert.equal(await prismaRepo.getProductById(1.5), null);
  });

  it('utrwala zmianę amount i wymusza ograniczenia SQL (CHECK, UNIQUE, FK, RESTRICT) przy pominięciu walidatora', async () => {
    await resetTestDatabaseTables(prisma, testDbName);
    await seedCatalog(prisma, rawJsonData);

    const updated = await updateProductAmount(prisma, '1', '19');
    assert.equal(updated.amount, 19);

    // Odczyt przez nowe połączenie potwierdza trwałość w bazie
    const freshClient = createScriptPrismaClient(testDatabaseUrl);
    try {
      const freshRepo = createPrismaProductRepository(freshClient);
      const reloaded = await freshRepo.getProductById(1);
      assert.equal(reloaded?.amount, 19);
    } finally {
      await freshClient.$disconnect();
    }

    // Skrypt odrzuca ujemny stan i nieistniejące ID
    await assert.rejects(() => updateProductAmount(prisma, '1', '-1'));
    await assert.rejects(() => updateProductAmount(prisma, '99999', '5'));

    const existing = await prisma.product.findUniqueOrThrow({ where: { id: 1 } });

    // Ominięcie walidatora — ograniczenia SQL muszą odrzucić błędny zapis
    await assert.rejects(() =>
      prisma.product.create({
        data: {
          id: 1001,
          code: 'NEGPRICE01',
          name: 'Ujemna cena',
          nameSortKey: computeNameSortKey('Ujemna cena'),
          description: 'Test',
          price: -10,
          amount: 1,
          date: new Date('2026-10-01T10:00:00.000Z'),
          image: '/images/products/cpu.webp',
          categoryId: existing.categoryId,
        },
      })
    );

    await assert.rejects(() =>
      prisma.product.create({
        data: {
          id: 1002,
          code: 'NEGAMNT001',
          name: 'Ujemny stan',
          nameSortKey: computeNameSortKey('Ujemny stan'),
          description: 'Test',
          price: 100,
          amount: -1,
          date: new Date('2026-10-01T10:00:00.000Z'),
          image: '/images/products/cpu.webp',
          categoryId: existing.categoryId,
        },
      })
    );

    await assert.rejects(() =>
      prisma.product.create({
        data: {
          id: 0,
          code: 'ZEROID0001',
          name: 'Zerowe ID',
          nameSortKey: computeNameSortKey('Zerowe ID'),
          description: 'Test',
          price: 100,
          amount: 1,
          date: new Date('2026-10-01T10:00:00.000Z'),
          image: '/images/products/cpu.webp',
          categoryId: existing.categoryId,
        },
      })
    );

    // Duplikat kodu
    await assert.rejects(() =>
      prisma.product.create({
        data: {
          id: 1003,
          code: existing.code,
          name: 'Duplikat kodu',
          nameSortKey: computeNameSortKey('Duplikat kodu'),
          description: 'Test',
          price: 100,
          amount: 1,
          date: new Date('2026-10-01T10:00:00.000Z'),
          image: '/images/products/cpu.webp',
          categoryId: existing.categoryId,
        },
      })
    );

    // Nieistniejąca kategoria (FK)
    await assert.rejects(() =>
      prisma.product.create({
        data: {
          id: 1004,
          code: 'BADCAT0001',
          name: 'Brak kategorii',
          nameSortKey: computeNameSortKey('Brak kategorii'),
          description: 'Test',
          price: 100,
          amount: 1,
          date: new Date('2026-10-01T10:00:00.000Z'),
          image: '/images/products/cpu.webp',
          categoryId: 999999,
        },
      })
    );

    // Blokada usunięcia kategorii, która ma przypisane produkty (ON DELETE RESTRICT)
    await assert.rejects(() =>
      prisma.category.delete({
        where: { id: existing.categoryId },
      })
    );
  });

  it('odrzuca Promise przy niedostępnej bazie zamiast zwracać [] lub null', async () => {
    const brokenClient = createScriptPrismaClient(
      'postgresql://user:wrong@127.0.0.1:1/nonexistent_test?connect_timeout=1'
    );
    const brokenRepo = createPrismaProductRepository(brokenClient);

    try {
      await assert.rejects(() => brokenRepo.getProducts({}));
      await assert.rejects(() => brokenRepo.getProductById(1));
    } finally {
      await brokenClient.$disconnect();
    }
  });

  it('wymusza ograniczenia modelu koszyka (Cart.userId, para cartId/productId, CHECK 1..99, CASCADE)', async () => {
    await resetTestDatabaseTables(prisma, testDbName);
    await seedCatalog(prisma, rawJsonData);

    const first = await seedDemoCart(prisma);
    const second = await seedDemoCart(prisma);
    assert.equal(first.cartId, second.cartId);
    assert.equal(second.itemsCount, 2);

    // Cart.userId jest unikalne
    await assert.rejects(() =>
      prisma.cart.create({ data: { userId: first.userId } })
    );

    // Para cartId/productId nie może się powtarzać
    await assert.rejects(() =>
      prisma.cartItem.create({
        data: { cartId: first.cartId, productId: 1, quantity: 1 },
      })
    );

    // CHECK (quantity BETWEEN 1 AND 99) odrzuca 0 i 100
    await assert.rejects(() =>
      prisma.cartItem.create({
        data: { cartId: first.cartId, productId: 3, quantity: 0 },
      })
    );
    await assert.rejects(() =>
      prisma.cartItem.create({
        data: { cartId: first.cartId, productId: 3, quantity: 100 },
      })
    );

    // Poprawna wartość graniczna 99 przechodzi
    const createdItem = await prisma.cartItem.create({
      data: { cartId: first.cartId, productId: 3, quantity: 99 },
    });
    assert.equal(createdItem.quantity, 99);

    // Usunięcie koszyka usuwa pozycje (ON DELETE CASCADE)
    await prisma.cart.delete({ where: { id: first.cartId } });
    const remainingItems = await prisma.cartItem.count({
      where: { cartId: first.cartId },
    });
    assert.equal(remainingItems, 0);
  });

  it('utrwala 4 deterministyczne zamówienia ze snapshotem ceny, obsługuje BigInt, CHECK i SetNull przy usunięciu produktu', async () => {
    await resetTestDatabaseTables(prisma, testDbName);
    await seedCatalog(prisma, rawJsonData);

    const first = await seedDemoOrders(prisma);
    const second = await seedDemoOrders(prisma);
    assert.equal(first.ordersCount, 4);
    assert.equal(second.ordersCount, 4);

    const orderBefore = await prisma.order.findUniqueOrThrow({
      where: { orderNumber: 'ORD-2026-0001' },
      include: { items: { orderBy: { id: 'asc' } } },
    });
    const product1ItemBefore = orderBefore.items.find((i) => i.productId === 1);
    assert.ok(product1ItemBefore);

    // Zmiana aktualnej ceny produktu NIE zmienia wartości zapisanego zamówienia (snapshot)
    await prisma.product.update({
      where: { id: 1 },
      data: { price: 999999 },
    });

    const orderAfter = await prisma.order.findUniqueOrThrow({
      where: { orderNumber: 'ORD-2026-0001' },
      include: { items: { orderBy: { id: 'asc' } } },
    });
    const product1ItemAfter = orderAfter.items.find((i) => i.productId === 1);
    assert.equal(orderAfter.totalPrice, orderBefore.totalPrice);
    assert.equal(product1ItemAfter?.unitPrice, product1ItemBefore.unitPrice);
    assert.equal(product1ItemAfter?.lineTotal, product1ItemBefore.lineTotal);

    // Usunięcie produktu nie usuwa historii zamówień (SetNull + zachowany snapshot)
    const category = await prisma.category.findUniqueOrThrow({
      where: { code: 'cpu' },
    });
    const tempProduct = await prisma.product.create({
      data: {
        id: 2001,
        code: 'TEMPORD001',
        name: 'Tymczasowy CPU',
        nameSortKey: computeNameSortKey('Tymczasowy CPU'),
        description: 'Produkt do testu SetNull',
        price: 2000000000,
        amount: 5,
        date: new Date('2026-10-01T10:00:00.000Z'),
        image: '/images/products/cpu.webp',
        categoryId: category.id,
      },
    });

    // Zakres BigInt: 2_000_000_000 * 3 = 6_000_000_000 > INT4 max (2_147_483_647)
    const bigLineTotal = BigInt(tempProduct.price) * BigInt(3);
    const bigOrder = await prisma.order.create({
      data: {
        orderNumber: 'ORD-2026-BIGINT',
        status: 'PAID',
        totalPrice: bigLineTotal,
        userId: orderBefore.userId,
        items: {
          create: [
            {
              productId: tempProduct.id,
              productName: tempProduct.name,
              productCode: tempProduct.code,
              unitPrice: tempProduct.price,
              quantity: 3,
              lineTotal: bigLineTotal,
            },
          ],
        },
      },
      include: { items: true },
    });
    assert.equal(bigOrder.totalPrice, BigInt('6000000000'));

    await prisma.product.delete({ where: { id: tempProduct.id } });

    const persistedOrder = await prisma.order.findUniqueOrThrow({
      where: { id: bigOrder.id },
      include: { items: true },
    });
    assert.equal(persistedOrder.items.length, 1);
    assert.equal(persistedOrder.items[0].productId, null);
    assert.equal(persistedOrder.items[0].productName, 'Tymczasowy CPU');
    assert.equal(persistedOrder.items[0].productCode, 'TEMPORD001');
    assert.equal(persistedOrder.items[0].unitPrice, 2000000000);
    assert.equal(persistedOrder.items[0].lineTotal, BigInt('6000000000'));

    // CHECK dodatniej ilości i nieujemnej ceny jednostkowej
    await assert.rejects(() =>
      prisma.orderItem.create({
        data: {
          orderId: bigOrder.id,
          productId: null,
          productName: 'Błędna ilość',
          productCode: 'BADQTY0001',
          unitPrice: 1000,
          quantity: 0,
          lineTotal: BigInt(0),
        },
      })
    );

    await assert.rejects(() =>
      prisma.orderItem.create({
        data: {
          orderId: bigOrder.id,
          productId: null,
          productName: 'Ujemna cena',
          productCode: 'BADPRC0001',
          unitPrice: -100,
          quantity: 1,
          lineTotal: BigInt(-100),
        },
      })
    );
  });
});