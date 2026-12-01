import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

export function createScriptPrismaClient(
  connectionString: string | undefined = process.env.DATABASE_URL
): PrismaClient {
  if (!connectionString) {
    throw new Error('Brak zmiennej środowiskowej DATABASE_URL.');
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}