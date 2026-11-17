'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import {
  parseProductSearchParams,
  ProductFilterValues,
  RawSearchParams,
} from '@/lib/search-params';

function toRawSearchParams(
  searchParams: ReturnType<typeof useSearchParams>
): RawSearchParams {
  const raw: RawSearchParams = {};

  for (const key of ['type', 'stock', 'sort'] as const) {
    const values = searchParams.getAll(key);
    if (values.length === 1) {
      raw[key] = values[0];
    } else if (values.length > 1) {
      raw[key] = values;
    }
  }

  return raw;
}

export default function ProductFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { filters } = parseProductSearchParams(toRawSearchParams(searchParams));

  function updateFilter<K extends keyof ProductFilterValues>(
    key: K,
    value: ProductFilterValues[K]
  ) {
    const nextFilters: ProductFilterValues = {
      ...filters,
      [key]: value,
    };

    const params = new URLSearchParams();
    if (nextFilters.type !== 'all') {
      params.set('type', nextFilters.type);
    }
    if (nextFilters.stock !== 'all') {
      params.set('stock', nextFilters.stock);
    }
    if (nextFilters.sort !== 'name') {
      params.set('sort', nextFilters.sort);
    }

    const query = params.toString();
    router.push(query ? `/product-list?${query}` : '/product-list');
  }

  function clearFilters() {
    router.push('/product-list');
  }

  const hasActiveQuery =
    filters.type !== 'all' ||
    filters.stock !== 'all' ||
    filters.sort !== 'name' ||
    searchParams.toString().length > 0;

  return (
    <div
      style={{
        display: 'flex',
        gap: '1rem',
        marginBottom: '2rem',
        flexWrap: 'wrap',
        alignItems: 'center',
      }}
    >
      <div>
        <label htmlFor="filter-type">Kategoria: </label>
        <select
          id="filter-type"
          value={filters.type}
          onChange={(e) =>
            updateFilter(
              'type',
              e.target.value as ProductFilterValues['type']
            )
          }
        >
          <option value="all">Wszystkie</option>
          <option value="cpu">Procesory (CPU)</option>
          <option value="gpu">Karty graficzne (GPU)</option>
          <option value="ram">Pamięć RAM</option>
          <option value="disk">Dyski</option>
        </select>
      </div>

      <div>
        <label htmlFor="filter-stock">Dostępność: </label>
        <select
          id="filter-stock"
          value={filters.stock}
          onChange={(e) =>
            updateFilter(
              'stock',
              e.target.value as ProductFilterValues['stock']
            )
          }
        >
          <option value="all">Wszystkie</option>
          <option value="available">Dostępne</option>
          <option value="unavailable">Niedostępne</option>
        </select>
      </div>

      <div>
        <label htmlFor="filter-sort">Sortowanie: </label>
        <select
          id="filter-sort"
          value={filters.sort}
          onChange={(e) =>
            updateFilter(
              'sort',
              e.target.value as ProductFilterValues['sort']
            )
          }
        >
          <option value="name">Po nazwie (A-Z)</option>
          <option value="newest">Od najnowszych</option>
        </select>
      </div>

      {hasActiveQuery && (
        <button
          type="button"
          onClick={clearFilters}
          style={{
            padding: '0.4rem 0.85rem',
            backgroundColor: '#cbd5e1',
            color: '#0f172a',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Wyczyść filtry
        </button>
      )}
    </div>
  );
}