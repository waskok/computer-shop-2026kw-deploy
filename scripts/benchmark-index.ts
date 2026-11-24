import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { createScriptPrismaClient } from '../lib/prisma-script';
import {
  assertConnectedToTestDb,
  assertSafeTestDatabaseUrl,
} from '../lib/test-db-guard';

const TOTAL_ROWS = 50_000;
const BENCHMARK_INDEX_NAME = 'idx_product_category_amount_date_id';

async function main() {
  const { url: testDatabaseUrl, dbName: testDbName } =
    assertSafeTestDatabaseUrl(
      process.env.DATABASE_URL_TEST,
      process.env.DATABASE_URL
    );

  const prisma = createScriptPrismaClient(testDatabaseUrl);

  try {
    await assertConnectedToTestDb(prisma, testDbName);

    // Upewnij się, że baza testowa ma aktualny schemat z migracji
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

    await prisma.$executeRawUnsafe(
      `DROP INDEX IF EXISTS "${BENCHMARK_INDEX_NAME}";`
    );
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "OrderItem", "Order", "CartItem", "Cart", "User", "Product", "Category" RESTART IDENTITY CASCADE;'
    );

    // 4 kategorie
    const categories = [
      { code: 'cpu', name: 'Procesory (CPU)' },
      { code: 'gpu', name: 'Karty graficzne (GPU)' },
      { code: 'ram', name: 'Pamięć RAM' },
      { code: 'disk', name: 'Dyski' },
    ];
    for (const cat of categories) {
      await prisma.category.create({ data: cat });
    }
    const gpuCategory = await prisma.category.findUniqueOrThrow({
      where: { code: 'gpu' },
    });

    // Wygeneruj 50 000 syntetycznych produktów (równo po 12 500 na kategorię;
    // w każdej kategorii dokładnie 5%, czyli 625 produktów, ma amount = 0)
    console.log(
      `Generowanie ${TOTAL_ROWS} syntetycznych rekordów w bazie testowej (${testDbName})...`
    );
    await prisma.$executeRawUnsafe(`
      INSERT INTO "Product" (
        "id", "code", "name", "nameSortKey", "description",
        "price", "amount", "date", "image", "categoryId"
      )
      SELECT
        gs AS "id",
        'TST' || LPAD(gs::text, 7, '0') AS "code",
        'Produkt testowy ' || gs AS "name",
        'produkt testowy ' || gs AS "nameSortKey",
        'Opis syntetyczny produktu numer ' || gs AS "description",
        10000 + ((gs * 37) % 500000) AS "price",
        CASE WHEN (((gs - 1) / 4) % 20) = 0 THEN 0 ELSE (gs % 50) + 1 END AS "amount",
        TIMESTAMPTZ '2026-01-01T00:00:00.000Z' + ((gs % 365) || ' days')::interval + ((gs % 86400) || ' seconds')::interval AS "date",
        '/images/products/gpu.webp' AS "image",
        ((gs - 1) % 4) + 1 AS "categoryId"
      FROM generate_series(1, ${TOTAL_ROWS}) AS gs;
    `);

    await prisma.$executeRawUnsafe('ANALYZE "Product";');

    const explainQuery = `
      EXPLAIN (ANALYZE, BUFFERS)
      SELECT p."id", p."code", p."name", p."price", p."amount", p."date"
      FROM "Product" p
      WHERE p."categoryId" = ${gpuCategory.id}
        AND p."amount" = 0
      ORDER BY p."date" DESC, p."id" ASC;
    `;

    console.log('\n=== 50 000 rekordów: PRZED dodaniem indeksu złożonego ===');
    const beforePlan =
      await prisma.$queryRawUnsafe<Array<{ 'QUERY PLAN': string }>>(
        explainQuery
      );
    for (const row of beforePlan) {
      console.log(row['QUERY PLAN']);
    }

    await prisma.$executeRawUnsafe(`
      CREATE INDEX "${BENCHMARK_INDEX_NAME}"
      ON "Product" ("categoryId", "amount", "date" DESC, "id" ASC);
    `);
    await prisma.$executeRawUnsafe('ANALYZE "Product";');

    console.log(
      '\n=== 50 000 rekordów: PO dodaniu indeksu złożonego (categoryId, amount, date DESC, id ASC) ==='
    );
    const afterPlan =
      await prisma.$queryRawUnsafe<Array<{ 'QUERY PLAN': string }>>(
        explainQuery
      );
    for (const row of afterPlan) {
      console.log(row['QUERY PLAN']);
    }

    const sizes = await prisma.$queryRawUnsafe<
      Array<{ table_size: string; index_size: string }>
    >(`
      SELECT
        pg_size_pretty(pg_relation_size('"Product"')) AS table_size,
        pg_size_pretty(pg_relation_size('"${BENCHMARK_INDEX_NAME}"')) AS index_size;
    `);
    console.log(
      `\nRozmiar tabeli Product (50 000 wierszy): ${sizes[0]?.table_size}, rozmiar indeksu ${BENCHMARK_INDEX_NAME}: ${sizes[0]?.index_size}`
    );

    // Porównanie dla małej tabeli (100 rekordów) z tym samym indeksem
    await prisma.$executeRawUnsafe('TRUNCATE TABLE "Product" CASCADE;');
    await prisma.$executeRawUnsafe(`
      INSERT INTO "Product" (
        "id", "code", "name", "nameSortKey", "description",
        "price", "amount", "date", "image", "categoryId"
      )
      SELECT
        gs AS "id",
        'TST' || LPAD(gs::text, 7, '0') AS "code",
        'Produkt testowy ' || gs AS "name",
        'produkt testowy ' || gs AS "nameSortKey",
        'Opis syntetyczny produktu numer ' || gs AS "description",
        10000 + ((gs * 37) % 500000) AS "price",
        CASE WHEN (((gs - 1) / 4) % 20) = 0 THEN 0 ELSE (gs % 50) + 1 END AS "amount",
        TIMESTAMPTZ '2026-01-01T00:00:00.000Z' + ((gs % 365) || ' days')::interval + ((gs % 86400) || ' seconds')::interval AS "date",
        '/images/products/gpu.webp' AS "image",
        ((gs - 1) % 4) + 1 AS "categoryId"
      FROM generate_series(1, 100) AS gs;
    `);
    await prisma.$executeRawUnsafe('ANALYZE "Product";');

    console.log(
      '\n=== 100 rekordów (z tym samym indeksem złożonym): plan PostgreSQL ==='
    );
    const smallPlan =
      await prisma.$queryRawUnsafe<Array<{ 'QUERY PLAN': string }>>(
        explainQuery
      );
    for (const row of smallPlan) {
      console.log(row['QUERY PLAN']);
    }
  } finally {
    try {
      await assertConnectedToTestDb(prisma, testDbName);
      await prisma.$executeRawUnsafe(
        `DROP INDEX IF EXISTS "${BENCHMARK_INDEX_NAME}";`
      );
      await prisma.$executeRawUnsafe(
        'TRUNCATE TABLE "OrderItem", "Order", "CartItem", "Cart", "User", "Product", "Category" RESTART IDENTITY CASCADE;'
      );
      console.log(
        '\nWyczyszczono syntetyczne dane i tymczasowy indeks z bazy testowej.'
      );
    } finally {
      await prisma.$disconnect();
    }
  }
}

main().catch((error: unknown) => {
  console.error('Błąd benchmarku indeksów:', error);
  process.exit(1);
});