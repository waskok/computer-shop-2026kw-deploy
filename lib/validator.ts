import { Product, ProductType } from '@/types/product';

const VALID_TYPES: ProductType[] = ['cpu', 'gpu', 'ram', 'disk'];
const MAX_INT = 2147483647;

export function validateProduct(data: unknown): Product {
  if (typeof data !== 'object' || data === null) {
    throw new Error('Produkt musi być obiektem.');
  }

  const p = data as Record<string, unknown>;

  //  ID 1..2147483647
  if (
    typeof p.id !== 'number' ||
    !Number.isSafeInteger(p.id) ||
    p.id < 1 ||
    p.id > MAX_INT
  ) {
    throw new Error(`Niepoprawne ID: ${p.id}`);
  }

  // 10 wielkich liter lub cyfr
  if (typeof p.code !== 'string' || !/^[A-Z0-9]{10}$/.test(p.code)) {
    throw new Error(`Niepoprawny kod produktu: ${p.code}`);
  }

  // nazwa
  if (
    typeof p.name !== 'string' ||
    p.name.trim().length === 0 ||
    p.name.includes('\u0000')
  ) {
    throw new Error(`Niepoprawna nazwa produktu: ${p.name}`);
  }

  // typ
  if (typeof p.type !== 'string' || !VALID_TYPES.includes(p.type as ProductType)) {
    throw new Error(`Niepoprawna kategoria produktu: ${p.type}`);
  }

  // cena grosze
  if (
    typeof p.price !== 'number' ||
    !Number.isSafeInteger(p.price) ||
    p.price < 0 ||
    p.price > MAX_INT
  ) {
    throw new Error(`Niepoprawna cena (grosze): ${p.price}`);
  }

  // szt
  if (
    typeof p.amount !== 'number' ||
    !Number.isSafeInteger(p.amount) ||
    p.amount < 0 ||
    p.amount > MAX_INT
  ) {
    throw new Error(`Niepoprawny stan magazynowy: ${p.amount}`);
  }

  // opisy
  if (typeof p.description !== 'string' || p.description.includes('\u0000')) {
    throw new Error(`Niepoprawny opis produktu: ${p.description}`);
  }

  // data
  if (
    typeof p.date !== 'string' ||
    p.date.includes('\u0000') ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(p.date)
  ) {
    throw new Error(`Niepoprawny format daty ISO: ${p.date}`);
  }
  const dateObj = new Date(p.date);
  if (isNaN(dateObj.getTime()) || dateObj.toISOString() !== p.date) {
    throw new Error(`Brak zgodności daty z toISOString(): ${p.date}`);
  }

  // sciezki do obrazow
  if (typeof p.image !== 'string' || !p.image.startsWith('/')) {
    throw new Error(`Niepoprawny URL obrazu: ${p.image}`);
  }

  return {
    id: p.id,
    code: p.code,
    name: p.name.trim(),
    type: p.type as ProductType,
    price: p.price,
    amount: p.amount,
    description: p.description,
    date: p.date,
    image: p.image,
  };
}

export function validateProductsCatalog(products: unknown[]): Product[] {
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