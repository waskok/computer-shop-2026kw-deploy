import 'dotenv/config';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { createScriptPrismaClient } from '../lib/prisma-script';
import { computeNameSortKey } from '../lib/sort-key';
import { reserveProductStockAtomic } from '../lib/stock-reservation';
import {
  assertConnectedToTestDb,
  assertSafeTestDatabaseUrl,
} from '../lib/test-db-guard';

const TEST_PRODUCT_ID = 9001;
const TEST_PRODUCT_CODE = 'CONCUR0001';
const ROUNDS = 5;

async function main() {
  const { url: testDatabaseUrl, dbName: testDbName } =
    assertSafeTestDatabaseUrl(
      process.env.DATABASE_URL_TEST,
      process.env.DATABASE_URL
    );

  const clientA = createScriptPrismaClient(testDatabaseUrl);
  const clientB = createScriptPrismaClient(testDatabaseUrl);

  try {
    await Promise.all([
      assertConnectedToTestDb(clientA, testDbName),
      assertConnectedToTestDb(clientB, testDbName),
    ]);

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

    const category = await clientA.category.upsert({
      where: { code: 'cpu' },
      update: { name: 'Procesory (CPU)' },
      create: { code: 'cpu', name: 'Procesory (CPU)' },
    });

    for (let round = 1; round <= ROUNDS; round++) {
      await clientA.product.upsert({
        where: { id: TEST_PRODUCT_ID },
        update: { amount: 1 },
        create: {
          id: TEST_PRODUCT_ID,
          code: TEST_PRODUCT_CODE,
          name: 'Produkt testowy współbieżności',
          nameSortKey: computeNameSortKey('Produkt testowy współbieżności'),
          description: 'Odrębny rekord testowy do próby rezerwacji ostatniej sztuki',
          price: 100000,
          amount: 1,
          date: new Date('2026-10-01T10:00:00.000Z'),
          image: '/images/products/cpu.webp',
          categoryId: category.id,
        },
      });

      const [resA, resB] = await Promise.all([
        reserveProductStockAtomic(clientA, TEST_PRODUCT_ID, 1),
        reserveProductStockAtomic(clientB, TEST_PRODUCT_ID, 1),
      ]);

      const succeeded = [resA, resB].filter((r) => r.reserved).length;
      const failed = [resA, resB].filter((r) => !r.reserved).length;

      const finalRow = await clientA.product.findUniqueOrThrow({
        where: { id: TEST_PRODUCT_ID },
        select: { amount: true },
      });

      assert.equal(succeeded, 1, `Runda ${round}: dokładnie 1 próba może się udać`);
      assert.equal(failed, 1, `Runda ${round}: dokładnie 1 próba musi zostać odrzucona`);
      assert.equal(finalRow.amount, 0, `Runda ${round}: końcowy stan musi wynosić 0`);

      console.log(
        `Runda ${round}/${ROUNDS}: klientA=${resA.reserved}, klientB=${resB.reserved}, stan końcowy=${finalRow.amount}`
      );
    }

    console.log(
      `\nSukces: we wszystkich ${ROUNDS} rundach dokładnie jedna równoległa próba zarezerwowała ostatnią sztukę.`
    );
  } finally {
    try {
      await assertConnectedToTestDb(clientA, testDbName);
      await clientA.product.deleteMany({ where: { id: TEST_PRODUCT_ID } });
    } finally {
      await Promise.all([clientA.$disconnect(), clientB.$disconnect()]);
    }
  }
}

main().catch((error: unknown) => {
  console.error('Błąd testu współbieżności:', error);
  process.exit(1);
});