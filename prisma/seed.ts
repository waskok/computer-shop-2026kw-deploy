import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { OrderStatus, PrismaClient } from '../lib/generated/prisma/client';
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

export const DEMO_USER = {
  id: 'demo-user-1',
  name: 'Jan Kowalski (Konto Demo)',
  email: 'demo.user@computer-shop.local',
  emailVerified: true,
  image: null as string | null,
};

const DEMO_CART_ITEMS: ReadonlyArray<{ productId: number; quantity: number }> =
  [
    { productId: 1, quantity: 1 },
    { productId: 2, quantity: 2 },
  ];

interface DemoOrderSpec {
  orderNumber: string;
  status: OrderStatus;
  createdAt: string;
  items: ReadonlyArray<{ productId: number; quantity: number }>;
}

export const DEMO_ORDERS: readonly DemoOrderSpec[] = [
  {
    orderNumber: 'ORD-2026-0001',
    status: 'COMPLETED',
    createdAt: '2026-10-05T10:15:00.000Z',
    items: [
      { productId: 1, quantity: 1 },
      { productId: 3, quantity: 2 },
    ],
  },
  {
    orderNumber: 'ORD-2026-0002',
    status: 'SHIPPED',
    createdAt: '2026-10-12T14:30:00.000Z',
    items: [{ productId: 2, quantity: 1 }],
  },
  {
    orderNumber: 'ORD-2026-0003',
    status: 'PAID',
    createdAt: '2026-10-20T09:00:00.000Z',
    items: [
      { productId: 4, quantity: 2 },
      { productId: 5, quantity: 1 },
    ],
  },
  {
    orderNumber: 'ORD-2026-0004',
    status: 'CANCELLED',
    createdAt: '2026-10-25T18:45:00.000Z',
    items: [{ productId: 6, quantity: 3 }],
  },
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

export async function seedDemoCart(
  prisma: PrismaClient
): Promise<{ userId: string; cartId: number; itemsCount: number }> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { id: DEMO_USER.id },
      update: {
        name: DEMO_USER.name,
        email: DEMO_USER.email,
        emailVerified: DEMO_USER.emailVerified,
        image: DEMO_USER.image,
      },
      create: DEMO_USER,
    });

    const cart = await tx.cart.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });

    for (const item of DEMO_CART_ITEMS) {
      await tx.cartItem.upsert({
        where: {
          cartId_productId: {
            cartId: cart.id,
            productId: item.productId,
          },
        },
        update: { quantity: item.quantity },
        create: {
          cartId: cart.id,
          productId: item.productId,
          quantity: item.quantity,
        },
      });
    }

    const itemsCount = await tx.cartItem.count({ where: { cartId: cart.id } });
    return { userId: user.id, cartId: cart.id, itemsCount };
  });
}

export async function seedDemoOrders(
  prisma: PrismaClient
): Promise<{ ordersCount: number }> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { id: DEMO_USER.id },
      update: {
        name: DEMO_USER.name,
        email: DEMO_USER.email,
        emailVerified: DEMO_USER.emailVerified,
        image: DEMO_USER.image,
      },
      create: DEMO_USER,
    });

    for (const spec of DEMO_ORDERS) {
      const existing = await tx.order.findUnique({
        where: { orderNumber: spec.orderNumber },
      });
      if (existing) {
        continue;
      }

      const productIds = spec.items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });
      const byId = new Map(products.map((p) => [p.id, p]));

      let totalPrice = BigInt(0);
      const itemData = spec.items.map((item) => {
        const product = byId.get(item.productId);
        if (!product) {
          throw new Error(
            `Brak produktu id=${item.productId} dla zamówienia ${spec.orderNumber}.`
          );
        }
        const lineTotal = BigInt(product.price) * BigInt(item.quantity);
        totalPrice += lineTotal;
        return {
          productId: product.id,
          productName: product.name,
          productCode: product.code,
          unitPrice: product.price,
          quantity: item.quantity,
          lineTotal,
        };
      });

      await tx.order.create({
        data: {
          orderNumber: spec.orderNumber,
          status: spec.status,
          totalPrice,
          userId: user.id,
          createdAt: new Date(spec.createdAt),
          items: {
            create: itemData,
          },
        },
      });
    }

    const ordersCount = await tx.order.count({ where: { userId: user.id } });
    return { ordersCount };
  });
}

async function main() {
  const dataPath = path.join(process.cwd(), 'data', 'products.json');
  const rawJson = fs.readFileSync(dataPath, 'utf-8');
  const parsed: unknown = JSON.parse(rawJson);

  const prisma = createScriptPrismaClient();

  try {
    const summary = await seedCatalog(prisma, parsed);
    const cartSummary = await seedDemoCart(prisma);
    const ordersSummary = await seedDemoOrders(prisma);
    const sample = await prisma.product.findUnique({
      where: { id: 1 },
      include: { category: true },
    });

    console.log(
      `Seed zakończony pomyślnie. Kategorie: ${summary.categoriesCount}, Produkty: ${summary.productsCount}, Pozycje koszyka demo: ${cartSummary.itemsCount}, Zamówienia demo: ${ordersSummary.ordersCount}.`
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