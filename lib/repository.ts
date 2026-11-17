import 'server-only';
import { Product, ProductCriteria, ProductRepository } from '@/types/product';
import productsData from '@/data/products.json';
import { validateProductsCatalog } from './validator';

export function getSortKey(name: string): Buffer {
  const normalized = name.normalize('NFC').toLowerCase().normalize('NFC');
  return Buffer.from(normalized, 'utf-8');
}

export function createRepository(
  initialCatalog: readonly Product[],
  delayMs: number = 0
): ProductRepository {
  const catalog = initialCatalog.map((item) => ({ ...item }));

  return {
    async getProducts(criteria: ProductCriteria = {}): Promise<Product[]> {
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }

      let result = catalog.map((item) => ({ ...item }));

      if (criteria.type) {
        result = result.filter((p) => p.type === criteria.type);
      }

      if (criteria.stock === 'available') {
        result = result.filter((p) => p.amount > 0);
      } else if (criteria.stock === 'unavailable') {
        result = result.filter((p) => p.amount === 0);
      }

      if (criteria.sort === 'newest') {
        result.sort((a, b) => {
          const timeA = new Date(a.date).getTime();
          const timeB = new Date(b.date).getTime();
          if (timeB !== timeA) {
            return timeB - timeA;
          }
          return a.id - b.id;
        });
      } else {
        result.sort((a, b) => {
          const bufA = getSortKey(a.name);
          const bufB = getSortKey(b.name);
          const cmp = Buffer.compare(bufA, bufB);
          if (cmp !== 0) {
            return cmp;
          }
          return a.id - b.id;
        });
      }

      return result;
    },

    async getProductById(id: number): Promise<Product | null> {
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
      const found = catalog.find((p) => p.id === id);
      return found ? { ...found } : null;
    },
  };
}

const validatedCatalog: Product[] = validateProductsCatalog(productsData);
export const repository: ProductRepository = createRepository(validatedCatalog, 500);