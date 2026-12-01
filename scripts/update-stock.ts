import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PrismaClient } from '../lib/generated/prisma/client';
import { createScriptPrismaClient } from '../lib/prisma-script';
import { parseNonNegativeInt, parseProductId } from '../lib/validator';

export async function updateProductAmount(
  prisma: PrismaClient,
  rawId: string,
  rawAmount: string
): Promise<{ id: number; code: string; name: string; amount: number }> {
  const id = parseProductId(rawId);
  if (id === null) {
    throw new Error(
      `Niepoprawne ID produktu: "${rawId}". Oczekiwano liczby całkowitej od 1 do 2147483647.`
    );
  }

  const amount = parseNonNegativeInt(rawAmount);
  if (amount === null) {
    throw new Error(
      `Niepoprawny stan magazynowy (amount): "${rawAmount}". Oczekiwano liczby całkowitej od 0 do 2147483647.`
    );
  }

  const result = await prisma.product.updateMany({
    where: { id },
    data: { amount },
  });

  if (result.count !== 1) {
    throw new Error(
      `Oczekiwano aktualizacji dokładnie 1 rekordu dla id=${id}, zaktualizowano: ${result.count}.`
    );
  }

  const updated = await prisma.product.findUniqueOrThrow({
    where: { id },
    select: { id: true, code: true, name: true, amount: true },
  });

  return updated;
}

async function main() {
  const [, , rawId, rawAmount] = process.argv;

  if (!rawId || rawAmount === undefined) {
    console.error(
      'Użycie: npx --no-install tsx scripts/update-stock.ts <id> <nowy_stan>'
    );
    process.exit(1);
  }

  const prisma = createScriptPrismaClient();

  try {
    const updated = await updateProductAmount(prisma, rawId, rawAmount);
    console.log(
      `Zaktualizowano produkt id=${updated.id} (${updated.code} – ${updated.name}): nowy stan = ${updated.amount} szt.`
    );
  } finally {
    await prisma.$disconnect();
  }
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  main().catch((error: unknown) => {
    console.error(
      'Błąd aktualizacji stanu magazynowego:',
      error instanceof Error ? error.message : error
    );
    process.exit(1);
  });
}