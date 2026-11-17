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
    <div className="flex flex-wrap items-end gap-4 rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="flex flex-col gap-1">
        <label
          htmlFor="filter-type"
          className="text-xs font-semibold tracking-wide text-slate-300 uppercase"
        >
          Kategoria
        </label>
        <select
          id="filter-type"
          value={filters.type}
          onChange={(e) =>
            updateFilter(
              'type',
              e.target.value as ProductFilterValues['type']
            )
          }
          className="rounded-md border border-slate-400 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 focus-visible:outline-3 focus-visible:outline-blue-400"
        >
          <option value="all">Wszystkie</option>
          <option value="cpu">Procesory (CPU)</option>
          <option value="gpu">Karty graficzne (GPU)</option>
          <option value="ram">Pamięć RAM</option>
          <option value="disk">Dyski</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="filter-stock"
          className="text-xs font-semibold tracking-wide text-slate-300 uppercase"
        >
          Dostępność
        </label>
        <select
          id="filter-stock"
          value={filters.stock}
          onChange={(e) =>
            updateFilter(
              'stock',
              e.target.value as ProductFilterValues['stock']
            )
          }
          className="rounded-md border border-slate-400 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 focus-visible:outline-3 focus-visible:outline-blue-400"
        >
          <option value="all">Wszystkie</option>
          <option value="available">Dostępne</option>
          <option value="unavailable">Niedostępne</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="filter-sort"
          className="text-xs font-semibold tracking-wide text-slate-300 uppercase"
        >
          Sortowanie
        </label>
        <select
          id="filter-sort"
          value={filters.sort}
          onChange={(e) =>
            updateFilter(
              'sort',
              e.target.value as ProductFilterValues['sort']
            )
          }
          className="rounded-md border border-slate-400 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 focus-visible:outline-3 focus-visible:outline-blue-400"
        >
          <option value="name">Po nazwie (A-Z)</option>
          <option value="newest">Od najnowszych</option>
        </select>
      </div>

      {hasActiveQuery && (
        <button
          type="button"
          onClick={clearFilters}
          className="cursor-pointer rounded-md bg-slate-300 px-3.5 py-1.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-200 focus-visible:outline-3 focus-visible:outline-blue-400"
        >
          Wyczyść filtry
        </button>
      )}
    </div>
  );
}