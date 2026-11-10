import { Product, ProductCriteria, ProductRepository } from '@/types/product';
import productsData from '@/data/products.json';
import { validateProductsCatalog } from './validator';

// zamiast server-only
if (typeof window !== 'undefined') {
  throw new Error('Moduł repozytorium danych może być używany wyłącznie po stronie serwera.');
}

const catalog: Product[] = validateProductsCatalog(productsData as unknown[]);

export function getSortKey(name: string): Buffer {
  const normalized = name.normalize('NFC').toLowerCase().normalize('NFC');
  return Buffer.from(normalized, 'utf-8');
}

export const repository: ProductRepository = {
  async getProducts(criteria: ProductCriteria = {}): Promise<Product[]> {

    let result = [...catalog];

    // filtrowanie po kaetgorii
    if (criteria.type) {
      result = result.filter((p) => p.type === criteria.type);
    }

    // filtrowanie po dostepnosci
    if (criteria.stock === 'available') {
      result = result.filter((p) => p.amount > 0);
    } else if (criteria.stock === 'unavailable') {
      result = result.filter((p) => p.amount === 0);
    }

    // sort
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
    const found = catalog.find((p) => p.id === id);
    return found ? { ...found } : null;
  },
};