import { cache } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { repository } from '@/lib/repository';
import { formatDate, formatPrice } from '@/lib/formatters';
import { parseProductId } from '@/lib/validator';

interface ProductDetailsPageProps {
  params: Promise<{ id: string }>;
}

const getProductByRawId = cache(async (rawId: string) => {
  const productId = parseProductId(rawId);
  if (productId === null) {
    return null;
  }

  return repository.getProductById(productId);
});

export async function generateMetadata({
  params,
}: ProductDetailsPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductByRawId(id);

  if (!product) {
    return {
      title: 'Nie znaleziono produktu | Sklep Komputerowy 2026',
    };
  }

  return {
    title: `${product.name} | Sklep Komputerowy 2026`,
    description: product.description,
  };
}

export default async function ProductDetailsPage({
  params,
}: ProductDetailsPageProps) {
  const { id } = await params;
  const product = await getProductByRawId(id);

  if (!product) {
    notFound();
  }

  return (
    <section>
      <p style={{ marginBottom: '1.5rem' }}>
        <Link
          href="/product-list"
          style={{
            display: 'inline-block',
            padding: '0.5rem 1rem',
            backgroundColor: '#334155',
            color: '#f8fafc',
            borderRadius: '6px',
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          &larr; Wróć do katalogu
        </Link>
      </p>

      <article
        style={{
          backgroundColor: '#f4f4f0',
          color: '#181817',
          border: '1px solid #ccc',
          borderRadius: '10px',
          padding: '1.5rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '2rem',
          alignItems: 'start',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '280px',
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
          }}
        >
          <Image
            src={product.image}
            alt={`Zdjęcie produktu ${product.name}`}
            fill
            sizes="(max-width: 768px) 100vw, 420px"
            style={{ objectFit: 'contain', padding: '1rem' }}
          />
        </div>

        <div>
          <span
            style={{
              fontSize: '0.85rem',
              textTransform: 'uppercase',
              color: '#444',
              fontWeight: 'bold',
            }}
          >
            Kategoria: {product.type}
          </span>

          <h1 style={{ fontSize: '1.6rem', margin: '0.4rem 0 0.75rem' }}>
            {product.name}
          </h1>

          <p style={{ fontSize: '0.95rem', color: '#333', margin: '0.25rem 0' }}>
            <strong>Kod produktu:</strong> {product.code}
          </p>

          <p
            style={{
              fontSize: '1.5rem',
              fontWeight: 'bold',
              margin: '1rem 0 0.5rem',
            }}
          >
            {formatPrice(product.price)}
          </p>

          <p
            style={{
              fontSize: '0.95rem',
              fontWeight: 'bold',
              color: product.amount > 0 ? '#15803d' : '#b91c1c',
              margin: '0 0 1rem',
            }}
          >
            {product.amount > 0
              ? `Dostępny (${product.amount} szt.)`
              : 'Brak w magazynie (0 szt.)'}
          </p>

          <p style={{ lineHeight: 1.6, margin: '0 0 1rem' }}>
            <strong>Opis:</strong> {product.description}
          </p>

          <p style={{ fontSize: '0.9rem', color: '#475569', margin: 0 }}>
            <strong>Data dodania:</strong> {formatDate(product.date)}
          </p>
        </div>
      </article>
    </section>
  );
}