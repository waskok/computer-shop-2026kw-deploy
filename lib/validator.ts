import { Product, ProductType } from '@/types/product';

const VALID_TYPES: ProductType[] = ['cpu', 'gpu', 'ram', 'disk'];
const MAX_INT = 2147483647;

export function parseProductId(rawId: string): number | null {
  if (!/^[1-9]\d*$/.test(rawId)) {
    return null;
  }

  const parsed = Number(rawId);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_INT) {
    return null;
  }

  return parsed;
}

export function parseNonNegativeInt(rawValue: string): number | null {
  if (!/^(0|[1-9]\d*)$/.test(rawValue)) {
    return null;
  }

  const parsed = Number(rawValue);
  if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > MAX_INT) {
    return null;
  }

  return parsed;
}

function isValidUnicodeString(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    !value.includes('\u0000') &&
    value.isWellFormed()
  );
}

export function validateProduct(data: unknown): Product {
  if (typeof data !== 'object' || data === null) {
    throw new Error('Produkt musi być obiektem.');
  }

  const p = data as Record<string, unknown>;

  if (
    typeof p.id !== 'number' ||
    !Number.isSafeInteger(p.id) ||
    p.id < 1 ||
    p.id > MAX_INT
  ) {
    throw new Error(`Niepoprawne ID: ${String(p.id)}`);
  }

  if (
    !isValidUnicodeString(p.code) ||
    !/^[A-Z0-9]{10}$/.test(p.code)
  ) {
    throw new Error(`Niepoprawny kod produktu: ${String(p.code)}`);
  }

  if (!isValidUnicodeString(p.name) || p.name.trim().length === 0) {
    throw new Error(`Niepoprawna nazwa produktu: ${String(p.name)}`);
  }

  if (
    typeof p.type !== 'string' ||
    !VALID_TYPES.includes(p.type as ProductType)
  ) {
    throw new Error(`Niepoprawna kategoria produktu: ${String(p.type)}`);
  }

  if (
    typeof p.price !== 'number' ||
    !Number.isSafeInteger(p.price) ||
    p.price < 0 ||
    p.price > MAX_INT
  ) {
    throw new Error(`Niepoprawna cena (grosze): ${String(p.price)}`);
  }

  if (
    typeof p.amount !== 'number' ||
    !Number.isSafeInteger(p.amount) ||
    p.amount < 0 ||
    p.amount > MAX_INT
  ) {
    throw new Error(`Niepoprawny stan magazynowy: ${String(p.amount)}`);
  }

  if (!isValidUnicodeString(p.description)) {
    throw new Error(`Niepoprawny opis produktu: ${String(p.description)}`);
  }

  if (
    !isValidUnicodeString(p.date) ||
    !/^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(p.date)
  ) {
    throw new Error(`Niepoprawny format daty ISO: ${String(p.date)}`);
  }

  const dateObj = new Date(p.date);
  if (Number.isNaN(dateObj.getTime()) || dateObj.toISOString() !== p.date) {
    throw new Error(`Brak zgodności daty z toISOString(): ${p.date}`);
  }

  if (!isValidUnicodeString(p.image) || !p.image.startsWith('/')) {
    throw new Error(`Niepoprawny URL obrazu: ${String(p.image)}`);
  }

  return {
    id: p.id,
    code: p.code,
    name: p.name,
    type: p.type as ProductType,
    price: p.price,
    amount: p.amount,
    description: p.description,
    date: p.date,
    image: p.image,
  };
}

export function validateProductsCatalog(products: unknown): Product[] {
  if (!Array.isArray(products)) {
    throw new Error('Katalog produktów musi być tablicą.');
  }

  const ids = new Set<number>();
  const codes = new Set<string>();
  const validatedProducts: Product[] = [];

  for (const item of products) {
    const validProduct = validateProduct(item);

    if (ids.has(validProduct.id)) {
      throw new Error(`Zduplikowane ID produktu: ${validProduct.id}`);
    }
    if (codes.has(validProduct.code)) {
      throw new Error(`Zduplikowany kod produktu: ${validProduct.code}`);
    }

    ids.add(validProduct.id);
    codes.add(validProduct.code);
    validatedProducts.push(validProduct);
  }

  return validatedProducts;
}