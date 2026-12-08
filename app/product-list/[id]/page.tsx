import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getProductByRawId } from '@/lib/product-queries';
import { formatDate, formatPrice } from '@/lib/formatters';
import AddToCartButton from '@/app/AddToCartButton';

interface ProductDetailsPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailsPageProps): Promise<Metadata> {
  await connection();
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
  await connection();
  const { id } = await params;
  const product = await getProductByRawId(id);

  if (!product) {
    notFound();
  }

  return (
    <section className="space-y-6">
      <p>
        <Link
          href="/product-list"
          className="inline-block rounded-md bg-slate-700 px-4 py-2 text-sm font-semibold text-slate-50 no-underline transition hover:bg-slate-600 focus-visible:outline-3 focus-visible:outline-blue-400"
        >
          &larr; Wróć do katalogu
        </Link>
      </p>

      <article className="grid grid-cols-1 items-start gap-6 rounded-xl border border-slate-300 bg-stone-100 p-6 text-slate-900 md:grid-cols-[minmax(240px,320px)_1fr]">
        <Link
          href={`/product-list/${product.id}/photo`}
          aria-label={`Powiększ zdjęcie produktu ${product.name}`}
          className="relative block h-72 w-full rounded-lg border border-slate-200 bg-white focus-visible:outline-3 focus-visible:outline-blue-400"
        >
          <Image
            src={product.image}
            alt={`Zdjęcie produktu ${product.name}`}
            fill
            sizes="(max-width: 768px) 100vw, 320px"
            className="object-contain p-4"
          />
        </Link>

        <div className="space-y-3">
          <span className="inline-block rounded bg-slate-200 px-2.5 py-0.5 text-xs font-bold tracking-wide text-slate-700 uppercase">
            Kategoria: {product.type}
          </span>

          <h1 className="text-2xl font-bold leading-snug text-slate-950">
            {product.name}
          </h1>

          <p className="text-sm text-slate-700">
            <strong>Kod produktu:</strong> {product.code}
          </p>

          <p className="pt-1 text-2xl font-bold text-slate-950">
            {formatPrice(product.price)}
          </p>

          <p
            className={`text-sm font-bold ${
              product.amount > 0 ? 'text-green-700' : 'text-red-700'
            }`}
          >
            {product.amount > 0
              ? `Dostępny (${product.amount} szt.)`
              : 'Brak w magazynie (0 szt.)'}
          </p>

          <div className="pt-1">
            <AddToCartButton
              productId={product.id}
              disabled={product.amount <= 0}
            />
          </div>

          <p className="leading-relaxed text-slate-800">
            <strong>Opis:</strong> {product.description}
          </p>

          <p className="text-sm text-slate-600">
            <strong>Data dodania:</strong> {formatDate(product.date)}
          </p>
        </div>
      </article>
    </section>
  );
}