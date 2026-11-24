import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PrismaClient } from '../lib/generated/prisma/client';
import { createScriptPrismaClient } from '../lib/prisma-script';
import { computeNameSortKey } from '../lib/sort-key';
import { validateProductsCatalog } from '../lib/validator';
import type { ProductType } from '../types/product';

export const SEED_CATEGORIES: ReadonlyArray<{
  code: ProductType;
  name: string;
}> = [
  { code: 'cpu', name: 'Procesory (CPU)' },
  { code: 'gpu', name: 'Karty graficzne (GPU)' },
  { code: 'ram', name: 'Pamięć RAM' },
  { code: 'disk', name: 'Dyski' },
];

export async function seedCatalog(
  prisma: PrismaClient,
  rawProducts: unknown
): Promise<{ categoriesCount: number; productsCount: number }> {
  const products = validateProductsCatalog(rawProducts);

  return prisma.$transaction(
    async (tx) => {
      const categoryIdByCode = new Map<ProductType, number>();

      for (const category of SEED_CATEGORIES) {
        const saved = await tx.category.upsert({
          where: { code: category.code },
          update: { name: category.name },
          create: {
            code: category.code,
            name: category.name,
          },
        });
        categoryIdByCode.set(category.code, saved.id);
      }

      for (const product of products) {
        const categoryId = categoryIdByCode.get(product.type);
        if (categoryId === undefined) {
          throw new Error(`Nieznana kategoria produktu: ${product.type}`);
        }

        const nameSortKey = computeNameSortKey(product.name);
        const date = new Date(product.date);

        await tx.product.upsert({
          where: { id: product.id },
          update: {
            code: product.code,
            name: product.name,
            nameSortKey,
            description: product.description,
            price: product.price,
            amount: product.amount,
            date,
            image: product.image,
            categoryId,
          },
          create: {
            id: product.id,
            code: product.code,
            name: product.name,
            nameSortKey,
            description: product.description,
            price: product.price,
            amount: product.amount,
            date,
            image: product.image,
            categoryId,
          },
        });
      }

      const [categoriesCount, productsCount] = await Promise.all([
        tx.category.count(),
        tx.product.count(),
      ]);

      return { categoriesCount, productsCount };
    },
    { timeout: 30000, maxWait: 10000 }
  );
}

async function main() {
  const dataPath = path.join(process.cwd(), 'data', 'products.json');
  const rawJson = fs.readFileSync(dataPath, 'utf-8');
  const parsed: unknown = JSON.parse(rawJson);

  const prisma = createScriptPrismaClient();

  try {
    const summary = await seedCatalog(prisma, parsed);
    const sample = await prisma.product.findUnique({
      where: { id: 1 },
      include: { category: true },
    });

    console.log(
      `Seed zakończony pomyślnie. Kategorie: ${summary.categoriesCount}, Produkty: ${summary.productsCount}.`
    );
    if (sample) {
      console.log(
        `Przykładowy rekord (id=1): code=${sample.code}, type=${sample.category.code}, price=${sample.price}, amount=${sample.amount}, date=${sample.date.toISOString()}`
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  main().catch((error: unknown) => {
    console.error('Błąd podczas wykonywania seeda:', error);
    process.exit(1);
  });
}