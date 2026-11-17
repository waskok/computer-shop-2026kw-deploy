'use client';

import { useRouter, useSearchParams } from 'next/navigation';

export default function ProductFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentType = searchParams.get('type') || '';
  const currentStock = searchParams.get('stock') || '';
  const currentSort = searchParams.get('sort') || 'name';

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`/product-list?${params.toString()}`);
  }

  return (
    <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
      <div>
        <label htmlFor="filter-type">Kategoria: </label>
        <select
          id="filter-type"
          value={currentType}
          onChange={(e) => updateFilter('type', e.target.value)}
          style={{ padding: '0.3rem 0.5rem', borderRadius: '4px' }}
        >
          <option value="">Wszystkie</option>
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
          value={currentStock}
          onChange={(e) => updateFilter('stock', e.target.value)}
          style={{ padding: '0.3rem 0.5rem', borderRadius: '4px' }}
        >
          <option value="">Wszystkie</option>
          <option value="available">Dostępne</option>
          <option value="unavailable">Niedostępne</option>
        </select>
      </div>

      <div>
        <label htmlFor="filter-sort">Sortowanie: </label>
        <select
          id="filter-sort"
          value={currentSort}
          onChange={(e) => updateFilter('sort', e.target.value)}
          style={{ padding: '0.3rem 0.5rem', borderRadius: '4px' }}
        >
          <option value="name">Po nazwie (A-Z)</option>
          <option value="newest">Od najnowszych</option>
        </select>
      </div>
    </div>
  );
}