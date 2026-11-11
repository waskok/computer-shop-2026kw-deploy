import { NextRequest, NextResponse } from 'next/server';
import { repository } from '@/lib/repository';
import { ProductCriteria, ProductType } from '@/types/product';

const VALID_TYPES: ProductType[] = ['cpu', 'gpu', 'ram', 'disk'];
const VALID_STOCKS = ['available', 'unavailable'] as const;
const VALID_SORTS = ['name', 'newest'] as const;

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const typeParam = searchParams.get('type');
  const stockParam = searchParams.get('stock');
  const sortParam = searchParams.get('sort');

  if (typeParam !== null && !VALID_TYPES.includes(typeParam as ProductType)) {
    return NextResponse.json(
      { error: 'Niepoprawny parametr type. Dozwolone: cpu, gpu, ram, disk.' },
      { status: 400 }
    );
  }

  if (
    stockParam !== null &&
    !VALID_STOCKS.includes(stockParam as (typeof VALID_STOCKS)[number])
  ) {
    return NextResponse.json(
      { error: 'Niepoprawny parametr stock. Dozwolone: available, unavailable.' },
      { status: 400 }
    );
  }

  if (
    sortParam !== null &&
    !VALID_SORTS.includes(sortParam as (typeof VALID_SORTS)[number])
  ) {
    return NextResponse.json(
      { error: 'Niepoprawny parametr sort. Dozwolone: name, newest.' },
      { status: 400 }
    );
  }

  const criteria: ProductCriteria = {
    type: typeParam ? (typeParam as ProductType) : undefined,
    stock: stockParam ? (stockParam as 'available' | 'unavailable') : undefined,
    sort: sortParam ? (sortParam as 'name' | 'newest') : 'name',
  };

  const products = await repository.getProducts(criteria);
  return NextResponse.json(products, { status: 200 });
}