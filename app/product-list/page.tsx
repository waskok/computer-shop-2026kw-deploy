import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { repository } from '@/lib/repository';
import { formatPrice } from '@/lib/formatters';
import { parseProductSearchParams, RawSearchParams } from '@/lib/search-params';
import ProductFilters from './ProductFilters';

export const dynamic = 'force-dynamic';

interface ProductListPageProps {
  searchParams: Promise<RawSearchParams>;
}

export default async function ProductListPage({
  searchParams,
}: ProductListPageProps) {
  const rawParams = await searchParams;
  const { criteria, warnings } = parseProductSearchParams(rawParams);

  //throw new Error('Symulowana awaria połączenia ze źródłem danych');

  const products = await repository.getProducts(criteria);

  return (
    <section>
      <h1>Katalog Produktów</h1>
      <p>Przeglądaj i filtruj nasz asortyment podzespołów komputerowych.</p>

      <Suspense fallback={<p>Ładowanie filtrów...</p>}>
        <ProductFilters />
      </Suspense>

      {warnings.length > 0 && (
        <div
          role="status"
          style={{
            marginBottom: '1.5rem',
            padding: '0.85rem 1rem',
            backgroundColor: 'rgba(251, 191, 36, 0.14)',
            border: '1px solid #f59e0b',
            borderRadius: '8px',
            color: '#fef3c7',
          }}
        >
          <p style={{ margin: '0 0 0.35rem', fontWeight: 600 }}>
            Uwaga dotycząca parametrów adresu:
          </p>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', listStyle: 'disc' }}>
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {products.length === 0 ? (
        <div
          style={{
            padding: '1.5rem',
            backgroundColor: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '8px',
          }}
        >
          <p style={{ marginTop: 0 }}>
            Brak produktów spełniających podane kryteria.
          </p>
          <Link
            href="/product-list"
            style={{
              display: 'inline-block',
              padding: '0.5rem 1rem',
              backgroundColor: '#cbd5e1',
              color: '#0f172a',
              borderRadius: '6px',
              textDecoration: 'none',
              fontWeight: 600,
            }}
          >
            Wyczyść filtry
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '1.5rem',
          }}
        >
          {products.map((product) => (
            <article
              key={product.id}
              style={{
                backgroundColor: '#f4f4f0',
                color: '#181817',
                border: '1px solid #ccc',
                borderRadius: '8px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '160px',
                    marginBottom: '0.5rem',
                  }}
                >
                  <Image
                    src={product.image}
                    alt={`Zdjęcie produktu ${product.name}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 240px"
                    style={{ objectFit: 'contain' }}
                  />
                </div>

                <span
                  style={{
                    fontSize: '0.8rem',
                    textTransform: 'uppercase',
                    color: '#444',
                    fontWeight: 'bold',
                  }}
                >
                  {product.type}
                </span>

                <h2 style={{ fontSize: '1.1rem', margin: '0.3rem 0' }}>
                  <Link
                    href={`/product-list/${product.id}`}
                    style={{ color: '#0f172a', textDecoration: 'none' }}
                  >
                    {product.name}
                  </Link>
                </h2>
                <p style={{ fontSize: '0.9rem', color: '#333' }}>
                  Kod: {product.code}
                </p>
              </div>

              <div style={{ marginTop: '1rem' }}>
                <p
                  style={{
                    fontSize: '1.2rem',
                    fontWeight: 'bold',
                    margin: '0.3rem 0',
                  }}
                >
                  {formatPrice(product.price)}
                </p>

                <p
                  style={{
                    fontSize: '0.85rem',
                    fontWeight: 'bold',
                    color: product.amount > 0 ? '#15803d' : '#b91c1c',
                  }}
                >
                  {product.amount > 0
                    ? `Dostępny (${product.amount} szt.)`
                    : 'Brak w magazynie'}
                </p>

                <Link
                  href={`/product-list/${product.id}`}
                  style={{
                    display: 'inline-block',
                    marginTop: '0.5rem',
                    padding: '0.45rem 0.9rem',
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    borderRadius: '6px',
                    textDecoration: 'none',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                  }}
                >
                  Zobacz szczegóły
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}