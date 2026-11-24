import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRepository, getSortKey } from '../repository';
import {
  parseProductId,
  validateProduct,
  validateProductsCatalog,
} from '../validator';
import { parseProductSearchParams } from '../search-params';
import { getNavAriaCurrent } from '../navigation';
import { parseCatalogSlug } from '../catalog-slug';
import { Product } from '@/types/product';

const baseProduct: Product = {
  id: 1,
  code: 'ABCDE12345',
  name: 'Procesor i7',
  type: 'cpu',
  price: 150000,
  amount: 10,
  description: 'Opis procesora',
  date: '2026-10-01T10:00:00.000Z',
  image: '/images/products/cpu.webp',
};

describe('Repozytorium i sortowanie', () => {
  it('sortuje zestaw testowy nazw rosnąco z remisami po ID bez mutowania wejścia', async () => {
    const fixture: Product[] = [
      { ...baseProduct, id: 2, code: 'CODE000002', name: 'ALFA' },
      { ...baseProduct, id: 1, code: 'CODE000001', name: 'alfa' },
      { ...baseProduct, id: 3, code: 'CODE000003', name: 'Beta' },
      { ...baseProduct, id: 4, code: 'CODE000004', name: 'Zeta' },
      { ...baseProduct, id: 5, code: 'CODE000005', name: 'Alfa' },
      { ...baseProduct, id: 6, code: 'CODE000006', name: 'Łącznik' },
    ];
    const snapshot = structuredClone(fixture);
    const repo = createRepository(fixture);

    const sorted = await repo.getProducts({ sort: 'name' });
    assert.deepStrictEqual(
      sorted.map((item) => item.id),
      [1, 2, 5, 3, 4, 6]
    );
    assert.deepStrictEqual(fixture, snapshot);
  });

  it('traktuje równoważne zapisy Unicode "Ą" oraz "A\\u0328" jako identyczne klucze bajtowe', () => {
    const key1 = getSortKey('Ą');
    const key2 = getSortKey('A\u0328');
    assert.equal(Buffer.compare(key1, key2), 0);
  });

  it('sortuje newest po dacie malejąco i rozstrzyga remisy przez ID rosnąco', async () => {
    const repo = createRepository([
      { ...baseProduct, id: 5, code: 'CODE000005', date: '2026-05-01T10:00:00.000Z' },
      { ...baseProduct, id: 2, code: 'CODE000002', date: '2026-05-01T10:00:00.000Z' },
      { ...baseProduct, id: 9, code: 'CODE000009', date: '2026-12-01T10:00:00.000Z' },
    ]);

    const sorted = await repo.getProducts({ sort: 'newest' });
    assert.deepStrictEqual(
      sorted.map((item) => item.id),
      [9, 2, 5]
    );
  });

  it('filtruje po dostępności oraz kategorii i zwraca pustą tablicę dla braku dopasowań', async () => {
    const repo = createRepository([
      { ...baseProduct, id: 1, code: 'CODE000001', type: 'cpu', amount: 5 },
      { ...baseProduct, id: 2, code: 'CODE000002', type: 'gpu', amount: 0 },
    ]);

    const available = await repo.getProducts({ stock: 'available' });
    assert.deepStrictEqual(available.map((p) => p.id), [1]);

    const unavailable = await repo.getProducts({ stock: 'unavailable' });
    assert.deepStrictEqual(unavailable.map((p) => p.id), [2]);

    const empty = await repo.getProducts({ type: 'ram' });
    assert.deepStrictEqual(empty, []);
  });

  it('zwraca produkt po ID lub null dla nieznanego ID', async () => {
    const repo = createRepository([baseProduct]);

    const found = await repo.getProductById(1);
    assert.equal(found?.id, 1);

    const unknown = await repo.getProductById(99999);
    assert.equal(unknown, null);
  });
});

describe('Walidator produktów', () => {
  it('akceptuje poprawny obiekt produktu', () => {
    assert.deepStrictEqual(validateProduct(baseProduct), baseProduct);
  });

  it('odrzuca duplikat ID oraz duplikat kodu w katalogu', () => {
    assert.throws(() =>
      validateProductsCatalog([
        baseProduct,
        { ...baseProduct, code: 'OTHER12345' },
      ])
    );

    assert.throws(() =>
      validateProductsCatalog([
        baseProduct,
        { ...baseProduct, id: 2 },
      ])
    );
  });

  it('odrzuca ujemną cenę oraz wartość 2147483648 w polach liczbowych', () => {
    assert.throws(() => validateProduct({ ...baseProduct, price: -100 }));
    assert.throws(() => validateProduct({ ...baseProduct, price: 2147483648 }));
    assert.throws(() => validateProduct({ ...baseProduct, id: 2147483648 }));
    assert.throws(() => validateProduct({ ...baseProduct, amount: 2147483648 }));
  });

  it('odrzuca niepoprawną datę ISO oraz rok 0000', () => {
    assert.throws(() =>
      validateProduct({ ...baseProduct, date: '2026-02-31T10:00:00.000Z' })
    );
    assert.throws(() =>
      validateProduct({ ...baseProduct, date: '0000-01-01T00:00:00.000Z' })
    );
  });

  it('odrzuca znak U+0000 w polach tekstowych', () => {
    assert.throws(() =>
      validateProduct({ ...baseProduct, name: 'Procesor\u0000' })
    );
  });
});

describe('Walidacja parametru ID z trasy', () => {
  it('akceptuje poprawne identyfikatory od 1 do 2147483647', () => {
    assert.equal(parseProductId('1'), 1);
    assert.equal(parseProductId('42'), 42);
    assert.equal(parseProductId('2147483647'), 2147483647);
  });

  it('odrzuca błędne formaty, zera wiodące, znaki i wartości spoza zakresu', () => {
    const invalidInputs = [
      'abc',
      '12abc',
      '0',
      '-1',
      '01',
      '+1',
      '1.5',
      ' 1',
      '',
      '2147483648',
      '9007199254740992',
    ];

    for (const input of invalidInputs) {
      assert.equal(parseProductId(input), null, `Oczekiwano null dla: ${input}`);
    }
  });
});

describe('Interpretacja parametrów zapytania katalogu', () => {
  it('przyjmuje poprawną kombinację parametrów', () => {
    const result = parseProductSearchParams({
      type: 'gpu',
      stock: 'available',
      sort: 'newest',
    });

    assert.deepStrictEqual(result.filters, {
      type: 'gpu',
      stock: 'available',
      sort: 'newest',
    });
    assert.deepStrictEqual(result.criteria, {
      type: 'gpu',
      stock: 'available',
      sort: 'newest',
    });
    assert.deepStrictEqual(result.warnings, []);
  });

  it('stosuje wartości domyślne przy braku parametrów i wartościach all', () => {
    const emptyParams = parseProductSearchParams({});
    assert.deepStrictEqual(emptyParams.filters, {
      type: 'all',
      stock: 'all',
      sort: 'name',
    });
    assert.deepStrictEqual(emptyParams.criteria, {
      type: undefined,
      stock: undefined,
      sort: 'name',
    });
    assert.deepStrictEqual(emptyParams.warnings, []);

    const explicitAll = parseProductSearchParams({
      type: 'all',
      stock: 'all',
      sort: 'name',
    });
    assert.deepStrictEqual(explicitAll.filters, {
      type: 'all',
      stock: 'all',
      sort: 'name',
    });
    assert.deepStrictEqual(explicitAll.warnings, []);
  });

  it('zastępuje nieznane wartości domyślnymi i dodaje komunikaty, zachowując poprawne', () => {
    const result = parseProductSearchParams({
      type: 'monitor',
      stock: 'available',
      sort: 'price',
    });

    assert.deepStrictEqual(result.filters, {
      type: 'all',
      stock: 'available',
      sort: 'name',
    });
    assert.deepStrictEqual(result.criteria, {
      type: undefined,
      stock: 'available',
      sort: 'name',
    });
    assert.equal(result.warnings.length, 2);
  });

  it('pomija pusty tekst i dodaje komunikat', () => {
    const result = parseProductSearchParams({
      type: '',
      stock: 'unavailable',
      sort: '',
    });

    assert.deepStrictEqual(result.filters, {
      type: 'all',
      stock: 'unavailable',
      sort: 'name',
    });
    assert.deepStrictEqual(result.criteria, {
      type: undefined,
      stock: 'unavailable',
      sort: 'name',
    });
    assert.equal(result.warnings.length, 2);
  });

  it('zastępuje powtórzony klucz wartością domyślną z komunikatem i ignoruje nieznane klucze', () => {
    const result = parseProductSearchParams({
      type: ['gpu', 'cpu'],
      sort: 'newest',
      unknownParam: 'test',
    });

    assert.deepStrictEqual(result.filters, {
      type: 'all',
      stock: 'all',
      sort: 'newest',
    });
    assert.deepStrictEqual(result.criteria, {
      type: undefined,
      stock: undefined,
      sort: 'newest',
    });
    assert.equal(result.warnings.length, 1);
  });
});

describe('Dopasowanie aktywnej sekcji nawigacji', () => {
  it('rozpoznaje stronę główną dokładnie', () => {
    assert.equal(getNavAriaCurrent('/', '/'), 'page');
    assert.equal(getNavAriaCurrent('/product-list', '/'), undefined);
    assert.equal(getNavAriaCurrent('/about', '/'), undefined);
  });

  it('wyróżnia katalog na /product-list oraz podstronach produktu z poszanowaniem granic segmentu', () => {
    assert.equal(getNavAriaCurrent('/product-list', '/product-list'), 'page');
    assert.equal(getNavAriaCurrent('/product-list/42', '/product-list'), 'true');
    assert.equal(
      getNavAriaCurrent('/product-list-test', '/product-list'),
      undefined
    );
    assert.equal(
      getNavAriaCurrent('/product-list2/42', '/product-list'),
      undefined
    );
  });
});

describe('Parsowanie segmentów wieloczęściowych /catalog', () => {
  it('obsługuje pusty slug (/catalog), poprawną kategorię oraz produkt w kategorii', () => {
    assert.deepStrictEqual(parseCatalogSlug(undefined), { kind: 'index' });
    assert.deepStrictEqual(parseCatalogSlug([]), { kind: 'index' });
    assert.deepStrictEqual(parseCatalogSlug(['cpu']), {
      kind: 'category',
      type: 'cpu',
    });
    assert.deepStrictEqual(parseCatalogSlug(['gpu', '14']), {
      kind: 'product',
      type: 'gpu',
      id: 14,
    });
  });

  it('odrzuca nieznaną kategorię, błędne ID lub za dużą liczbę segmentów', () => {
    assert.deepStrictEqual(parseCatalogSlug(['monitor']), { kind: 'invalid' });
    assert.deepStrictEqual(parseCatalogSlug(['cpu', 'abc']), { kind: 'invalid' });
    assert.deepStrictEqual(parseCatalogSlug(['cpu', '0']), { kind: 'invalid' });
    assert.deepStrictEqual(parseCatalogSlug(['cpu', '1', 'extra']), {
      kind: 'invalid',
    });
  });
});