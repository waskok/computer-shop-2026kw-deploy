import { ProductType } from '@/types/product';
import { parseProductId } from './validator';

const VALID_TYPES: readonly ProductType[] = ['cpu', 'gpu', 'ram', 'disk'];

export type ParsedCatalogSlug =
  | { kind: 'index' }
  | { kind: 'category'; type: ProductType }
  | { kind: 'product'; type: ProductType; id: number }
  | { kind: 'invalid' };

export function parseCatalogSlug(slug?: string[]): ParsedCatalogSlug {
  if (!slug || slug.length === 0) {
    return { kind: 'index' };
  }

  if (slug.length > 2) {
    return { kind: 'invalid' };
  }

  const rawType = slug[0];
  if (!VALID_TYPES.includes(rawType as ProductType)) {
    return { kind: 'invalid' };
  }

  const type = rawType as ProductType;

  if (slug.length === 1) {
    return { kind: 'category', type };
  }

  const id = parseProductId(slug[1]);
  if (id === null) {
    return { kind: 'invalid' };
  }

  return { kind: 'product', type, id };
}