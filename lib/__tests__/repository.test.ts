import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getSortKey } from '../repository';
import { validateProduct } from '../validator';
import { Product } from '@/types/product';

describe('Porównywanie nazw', () => {
  it('poprawnie sortuje zestaw testowy', () => {
    const fixture = [
      { id: 2, name: 'ALFA' },
      { id: 1, name: 'alfa' },
      { id: 3, name: 'Beta' },
      { id: 4, name: 'Zeta' },
      { id: 5, name: 'Alfa' },
      { id: 6, name: 'Łącznik' },
    ];

    const sorted = [...fixture].sort((a, b) => {
      const bufA = getSortKey(a.name);
      const bufB = getSortKey(b.name);
      const cmp = Buffer.compare(bufA, bufB);
      return cmp !== 0 ? cmp : a.id - b.id;
    });

    const sortedIds = sorted.map((item) => item.id);
  
    assert.deepStrictEqual(sortedIds, [1, 2, 5, 3, 4, 6]);
  });

  it('traktuje zapisy Unicode "Ą" oraz "A\\u0328" jako identyczne klucze bajtowe', () => {
    const key1 = getSortKey('Ą');
    const key2 = getSortKey('A\u0328');
    assert.equal(Buffer.compare(key1, key2), 0);
  });
});

describe('Walidator produktów', () => {
  const validProduct: Product = {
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

  it('akceptuje poprawny obiekt produktu', () => {
    assert.deepStrictEqual(validateProduct(validProduct), validProduct);
  });

  it('odrzuca cenę ujemną oraz wartość 2147483648 przekraczającą zakres', () => {
    assert.throws(() => validateProduct({ ...validProduct, price: -100 }));
    assert.throws(() => validateProduct({ ...validProduct, price: 2147483648 }));
  });

  it('odrzuca niepoprawny format daty ISO oraz brak zgodności z toISOString', () => {
    assert.throws(() => validateProduct({ ...validProduct, date: '2026-02-31T10:00:00.000Z' }));
  });

  it('odrzuca znaki null U+0000 w polach tekstowych', () => {
    assert.throws(() => validateProduct({ ...validProduct, name: 'Procesor\u0000' }));
  });
});