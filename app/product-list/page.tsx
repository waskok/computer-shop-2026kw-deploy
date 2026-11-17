import Image from 'next/image';
import Link from 'next/link';
import { repository } from '@/lib/repository';
import { formatPrice } from '@/lib/formatters';

export const dynamic = 'force-dynamic';

export default async function ProductListPage() {
  //throw new Error('Symulowana awaria połączenia ze źródłem danych');

  const products = await repository.getProducts({ sort: 'name' });

  return (
    <section>
      <h1>Katalog Produktów</h1>
      <p>Przeglądaj nasz asortyment podzespołów komputerowych.</p>

      {products.length === 0 ? (
        <p>Brak produktów w katalogu.</p>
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