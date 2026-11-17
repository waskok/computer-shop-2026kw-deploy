import { ProductCriteria, ProductType } from '@/types/product';

export type RawSearchParams = Record<string, string | string[] | undefined>;

export type TypeFilterValue = 'all' | ProductType;
export type StockFilterValue = 'all' | 'available' | 'unavailable';
export type SortFilterValue = 'name' | 'newest';

export interface ProductFilterValues {
  type: TypeFilterValue;
  stock: StockFilterValue;
  sort: SortFilterValue;
}

export interface ParsedProductSearchParams {
  filters: ProductFilterValues;
  criteria: ProductCriteria;
  warnings: string[];
}

const VALID_TYPE_VALUES: readonly TypeFilterValue[] = [
  'all',
  'cpu',
  'gpu',
  'ram',
  'disk',
];
const VALID_STOCK_VALUES: readonly StockFilterValue[] = [
  'all',
  'available',
  'unavailable',
];
const VALID_SORT_VALUES: readonly SortFilterValue[] = ['name', 'newest'];

function parseEnumParam<T extends string>(
  rawValue: string | string[] | undefined,
  allowedValues: readonly T[],
  defaultValue: T,
  label: string,
  warnings: string[]
): T {
  if (rawValue === undefined) {
    return defaultValue;
  }

  if (Array.isArray(rawValue)) {
    warnings.push(
      `Powtórzono parametr „${label}” – zastosowano wartość domyślną.`
    );
    return defaultValue;
  }

  if (rawValue === '') {
    warnings.push(
      `Pusta wartość parametru „${label}” została pominięta – zastosowano wartość domyślną.`
    );
    return defaultValue;
  }

  if (!allowedValues.includes(rawValue as T)) {
    warnings.push(
      `Nieznana wartość parametru „${label}” została pominięta – zastosowano wartość domyślną.`
    );
    return defaultValue;
  }

  return rawValue as T;
}

export function parseProductSearchParams(
  rawParams: RawSearchParams
): ParsedProductSearchParams {
  const warnings: string[] = [];

  const type = parseEnumParam(
    rawParams.type,
    VALID_TYPE_VALUES,
    'all',
    'kategoria (type)',
    warnings
  );
  const stock = parseEnumParam(
    rawParams.stock,
    VALID_STOCK_VALUES,
    'all',
    'dostępność (stock)',
    warnings
  );
  const sort = parseEnumParam(
    rawParams.sort,
    VALID_SORT_VALUES,
    'name',
    'sortowanie (sort)',
    warnings
  );

  return {
    filters: { type, stock, sort },
    criteria: {
      type: type === 'all' ? undefined : type,
      stock: stock === 'all' ? undefined : stock,
      sort,
    },
    warnings,
  };
}