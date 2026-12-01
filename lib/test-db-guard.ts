import type { PrismaClient } from './generated/prisma/client';

export function assertSafeTestDatabaseUrl(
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
      `Skrypty i testy bazowe mogą działać wyłącznie na lokalnej bazie (otrzymano host: ${parsed.hostname}).`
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

export async function assertConnectedToTestDb(
  prisma: PrismaClient,
  expectedDbName: string
): Promise<void> {
  const rows = await prisma.$queryRaw<Array<{ current_database: string }>>`
    SELECT current_database()
  `;
  const currentDb = rows[0]?.current_database;
  if (currentDb !== expectedDbName) {
    throw new Error(
      `Połączono z bazą "${String(currentDb)}", a oczekiwano bazy testowej "${expectedDbName}". Przerywam.`
    );
  }
}