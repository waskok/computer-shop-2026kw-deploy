import 'server-only';
import { cache } from 'react';
import { repository } from '@/lib/repository';
import { parseProductId } from '@/lib/validator';

export const getProductByRawId = cache(async (rawId: string) => {
  const productId = parseProductId(rawId);
  if (productId === null) {
    return null;
  }

  return repository.getProductById(productId);
});