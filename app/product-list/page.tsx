import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { repository } from '@/lib/repository';
import { formatPrice } from '@/lib/formatters';
import { parseProductSearchParams, RawSearchParams } from '@/lib/search-params';
import AddToCartButton from '@/app/AddToCartButton';
import ProductFilters from './ProductFilters';

interface ProductListPageProps {
  searchParams: Promise<RawSearchParams>;
}

export default async function ProductListPage({
  searchParams,
}: ProductListPageProps) {
  await connection();
  const rawParams = await searchParams;
  const { criteria, warnings } = parseProductSearchParams(rawParams);

  const products = await repository.getProducts(criteria);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Katalog Produktów</h1>
        <p className="mt-1 text-slate-300">
          Przeglądaj i filtruj nasz asortyment podzespołów komputerowych.
        </p>
      </div>

      <Suspense
        fallback={<p className="text-sm text-slate-300">Ładowanie...</p>}
      >
        <ProductFilters />
      </Suspense>

      {warnings.length > 0 && (
        <div
          role="status"
          className="rounded-lg border border-amber-500 bg-amber-400/15 px-4 py-3 text-amber-100"
        >
          <p className="mb-1 font-semibold">
            Uwaga dotycząca parametrów adresu:
          </p>
          <ul className="list-disc pl-5 text-sm">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {products.length === 0 ? (
        <div className="space-y-4 rounded-lg border border-white/15 bg-white/5 p-6">
          <p className="text-slate-200">
            Brak produktów spełniających podane kryteria.
          </p>
          <Link
            href="/product-list"
            className="inline-block rounded-md bg-slate-300 px-4 py-2 text-sm font-semibold text-slate-900 no-underline hover:bg-slate-200 focus-visible:outline-3 focus-visible:outline-blue-400"
          >
            Wyczyść filtry
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {products.map((product) => (
            <article
              key={product.id}
              className="flex flex-col justify-between rounded-xl border border-slate-300 bg-stone-100 p-4 text-slate-900"
            >
              <div>
                <Link
                  href={`/product-list/${product.id}/photo`}
                  aria-label={`Powiększ zdjęcie produktu ${product.name}`}
                  className="relative mb-3 block h-40 w-full rounded-md bg-white focus-visible:outline-3 focus-visible:outline-blue-400"
                >
                  <Image
                    src={product.image}
                    alt={`Zdjęcie produktu ${product.name}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 240px"
                    className="object-contain p-2"
                  />
                </Link>

                <span className="text-xs font-bold tracking-wide text-slate-600 uppercase">
                  {product.type}
                </span>

                <h2 className="my-1 text-lg font-bold leading-snug">
                  <Link
                    href={`/product-list/${product.id}`}
                    className="text-slate-900 no-underline hover:underline focus-visible:outline-3 focus-visible:outline-blue-400"
                  >
                    {product.name}
                  </Link>
                </h2>
                <p className="text-sm text-slate-600">Kod: {product.code}</p>
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-xl font-bold text-slate-950">
                  {formatPrice(product.price)}
                </p>

                <p
                  className={`text-sm font-bold ${
                    product.amount > 0 ? 'text-green-700' : 'text-red-700'
                  }`}
                >
                  {product.amount > 0
                    ? `Dostępny (${product.amount} szt.)`
                    : 'Brak w magazynie'}
                </p>

                <div className="flex flex-wrap items-start gap-2">
                  <Link
                    href={`/product-list/${product.id}`}
                    className="inline-block rounded-md bg-slate-800 px-3.5 py-2 text-sm font-semibold text-slate-50 no-underline transition hover:bg-slate-700 focus-visible:outline-3 focus-visible:outline-blue-400"
                  >
                    Zobacz szczegóły
                  </Link>
                  <AddToCartButton
                    productId={product.id}
                    disabled={product.amount <= 0}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}