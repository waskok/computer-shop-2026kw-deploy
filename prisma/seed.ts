import 'dotenv/config';
import { createScriptPrismaClient } from '../lib/prisma-script';

async function main() {
  const prisma = createScriptPrismaClient();

  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('Połączenie skryptu seed z bazą PostgreSQL działa.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('Błąd skryptu seed:', error);
  process.exit(1);
});