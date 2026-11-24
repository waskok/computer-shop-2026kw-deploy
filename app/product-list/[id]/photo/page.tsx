import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getProductByRawId } from '@/lib/product-queries';

interface ProductPhotoPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ProductPhotoPageProps): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const product = await getProductByRawId(id);

  if (!product) {
    return {
      title: 'Nie znaleziono zdjęcia | Sklep Komputerowy 2026',
    };
  }

  return {
    title: `Zdjęcie: ${product.name} | Sklep Komputerowy 2026`,
    description: `Pełny podgląd zdjęcia produktu ${product.name}`,
  };
}

export default async function ProductPhotoPage({
  params,
}: ProductPhotoPageProps) {
  await connection();
  const { id } = await params;
  const product = await getProductByRawId(id);

  if (!product) {
    notFound();
  }

  return (
    <section>
      <p
        style={{
          marginBottom: '1rem',
          display: 'flex',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <Link
          href={`/product-list/${product.id}`}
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
          &larr; Wróć do produktu
        </Link>
        <Link
          href="/product-list"
          style={{
            display: 'inline-block',
            padding: '0.5rem 1rem',
            backgroundColor: '#1e293b',
            color: '#e2e8f0',
            borderRadius: '6px',
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          Katalog produktów
        </Link>
      </p>

      <h1 style={{ fontSize: '1.35rem', marginBottom: '1rem' }}>
        {product.name}
      </h1>

      <div
        className="fullscreen-image"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '10px',
          border: '1px solid #cbd5e1',
        }}
      >
        <Image
          src={product.image}
          alt={`Powiększone zdjęcie produktu ${product.name}`}
          fill
          sizes="(max-width: 768px) 100vw, 900px"
          style={{ objectFit: 'contain', padding: '1.5rem' }}
        />
      </div>
    </section>
  );
}