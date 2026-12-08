import 'server-only';
import { attachDatabasePool } from '@vercel/functions';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '@/lib/generated/prisma/client';
import { logServerError } from './safe-log';

const DEFAULT_PG_POOL_MAX = 5;
const MAX_PG_POOL_LIMIT = 20;

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  pgPool?: Pool;
};

function resolvePoolMax(raw: string | undefined): number {
  if (!raw || raw.trim() === '') {
    return DEFAULT_PG_POOL_MAX;
  }

  const trimmed = raw.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) {
    throw new Error(
      `Niepoprawna wartość PG_POOL_MAX: "${raw}". Podaj liczbę całkowitą od 1 do ${MAX_PG_POOL_LIMIT}.`
    );
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_PG_POOL_LIMIT) {
    throw new Error(
      `Niepoprawna wartość PG_POOL_MAX: "${raw}". Podaj liczbę całkowitą od 1 do ${MAX_PG_POOL_LIMIT}.`
    );
  }

  return parsed;
}

export function getPrisma(): PrismaClient {
  if (globalForPrisma.prisma) {
    return globalForPrisma.prisma;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('Brak zmiennej środowiskowej DATABASE_URL.');
  }

  const pool =
    globalForPrisma.pgPool ??
    new Pool({
      connectionString,
      max: resolvePoolMax(process.env.PG_POOL_MAX),
      idleTimeoutMillis: 10_000,
    });

  if (!globalForPrisma.pgPool) {
    pool.on('error', (error) => {
      logServerError('pg.Pool', error);
    });
    attachDatabasePool(pool);
    globalForPrisma.pgPool = pool;
  }

  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({ adapter });
  globalForPrisma.prisma = client;
  return client;
}