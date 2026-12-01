import type { Prisma, PrismaClient } from './generated/prisma/client';
import type {
  Product,
  ProductCriteria,
  ProductRepository,
  ProductType,
} from '@/types/product';

const MAX_INT = 2147483647;
const VALID_TYPES: readonly ProductType[] = ['cpu', 'gpu', 'ram', 'disk'];

type PrismaProductWithCategory = Prisma.ProductGetPayload<{
  include: { category: { select: { code: true } } };
}>;

function toDomainProduct(record: PrismaProductWithCategory): Product {
  const categoryCode = record.category.code;
  if (!VALID_TYPES.includes(categoryCode as ProductType)) {
    throw new Error(`Nieznany kod kategorii w bazie danych: ${categoryCode}`);
  }

  return {
    id: record.id,
    code: record.code,
    name: record.name,
    type: categoryCode as ProductType,
    price: record.price,
    amount: record.amount,
    description: record.description,
    date: record.date.toISOString(),
    image: record.image,
  };
}

export function createPrismaProductRepository(
  clientOrFactory: PrismaClient | (() => PrismaClient)
): ProductRepository {
  const resolveClient =
    typeof clientOrFactory === 'function'
      ? clientOrFactory
      : () => clientOrFactory;

  return {
    async getProducts(criteria: ProductCriteria = {}): Promise<Product[]> {
      const prisma = resolveClient();
      const where: Prisma.ProductWhereInput = {};

      if (criteria.type) {
        where.category = { code: criteria.type };
      }

      if (criteria.stock === 'available') {
        where.amount = { gt: 0 };
      } else if (criteria.stock === 'unavailable') {
        where.amount = 0;
      }

      const orderBy: Prisma.ProductOrderByWithRelationInput[] =
        criteria.sort === 'newest'
          ? [{ date: 'desc' }, { id: 'asc' }]
          : [{ nameSortKey: 'asc' }, { id: 'asc' }];

      const rows = await prisma.product.findMany({
        where,
        orderBy,
        include: {
          category: {
            select: { code: true },
          },
        },
      });

      return rows.map(toDomainProduct);
    },

    async getProductById(id: number): Promise<Product | null> {
      if (!Number.isSafeInteger(id) || id < 1 || id > MAX_INT) {
        return null;
      }

      const prisma = resolveClient();
      const row = await prisma.product.findUnique({
        where: { id },
        include: {
          category: {
            select: { code: true },
          },
        },
      });

      return row ? toDomainProduct(row) : null;
    },
  };
}