import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { repository } from '@/lib/repository';
import { parseCatalogSlug } from '@/lib/catalog-slug';
import { formatDate, formatPrice } from '@/lib/formatters';
import { ProductType } from '@/types/product';

const CATEGORY_LABELS: Record<ProductType, string> = {
  cpu: 'Procesory (CPU)',
  gpu: 'Karty graficzne (GPU)',
  ram: 'Pamięć RAM',
  disk: 'Dyski',
};

const ALL_CATEGORIES: readonly ProductType[] = ['cpu', 'gpu', 'ram', 'disk'];

interface CatalogPageProps {
  params: Promise<{ slug?: string[] }>;
}

export async function generateMetadata({
  params,
}: CatalogPageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const parsed = parseCatalogSlug(slug);

  if (parsed.kind === 'index') {
    return { title: 'Katalog według kategorii | Sklep Komputerowy 2026' };
  }

  if (parsed.kind === 'category') {
    return {
      title: `${CATEGORY_LABELS[parsed.type]} | Sklep Komputerowy 2026`,
    };
  }

  if (parsed.kind === 'product') {
    const product = await repository.getProductById(parsed.id);
    if (!product || product.type !== parsed.type) {
      return { title: 'Nie znaleziono w katalogu | Sklep Komputerowy 2026' };
    }
    return {
      title: `${product.name} (${parsed.type.toUpperCase()}) | Sklep Komputerowy 2026`,
    };
  }

  return { title: 'Nie znaleziono w katalogu | Sklep Komputerowy 2026' };
}

export default async function CatalogCatchAllPage({
  params,
}: CatalogPageProps) {
  await connection();
  const { slug } = await params;
  const parsed = parseCatalogSlug(slug);

  if (parsed.kind === 'invalid') {
    notFound();
  }

  if (parsed.kind === 'product') {
    const product = await repository.getProductById(parsed.id);
    if (!product || product.type !== parsed.type) {
      notFound();
    }

    return (
      <section className="space-y-6">
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/catalog/${product.type}`}
            className="inline-block rounded-md bg-slate-700 px-4 py-2 text-sm font-semibold text-slate-50 no-underline hover:bg-slate-600"
          >
            &larr; Kategoria: {CATEGORY_LABELS[product.type]}
          </Link>
          <Link
            href="/catalog"
            className="inline-block rounded-md bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 no-underline hover:bg-slate-700"
          >
            Wszystkie kategorie
          </Link>
        </div>

        <article className="grid grid-cols-1 gap-6 rounded-xl border border-slate-300 bg-stone-100 p-6 text-slate-900 md:grid-cols-[280px_1fr]">
          <div className="relative h-64 w-full rounded-lg border border-slate-200 bg-white">
            <Image
              src={product.image}
              alt={`Zdjęcie produktu ${product.name}`}
              fill
              sizes="(max-width: 768px) 100vw, 280px"
              className="object-contain p-4"
            />
          </div>

          <div className="space-y-3">
            <span className="text-xs font-bold tracking-wide text-slate-600 uppercase">
              {CATEGORY_LABELS[product.type]}
            </span>
            <h1 className="text-2xl font-bold">{product.name}</h1>
            <p className="text-sm text-slate-700">
              <strong>Kod:</strong> {product.code}
            </p>
            <p className="text-2xl font-bold">{formatPrice(product.price)}</p>
            <p
              className={`text-sm font-bold ${
                product.amount > 0 ? 'text-green-700' : 'text-red-700'
              }`}
            >
              {product.amount > 0
                ? `Dostępny (${product.amount} szt.)`
                : 'Brak w magazynie (0 szt.)'}
            </p>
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

  const selectedType = parsed.kind === 'category' ? parsed.type : undefined;
  const products = await repository.getProducts({
    type: selectedType,
    sort: 'name',
  });

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          {selectedType
            ? `Katalog: ${CATEGORY_LABELS[selectedType]}`
            : 'Katalog według kategorii (/catalog)'}
        </h1>
        <p className="mt-1 text-slate-300">
          Widok oparty o opcjonalny segment wieloczęściowy{' '}
          <code>[[...slug]]</code>.
        </p>
      </div>

      <nav aria-label="Kategorie katalogu" className="flex flex-wrap gap-2">
        <Link
          href="/catalog"
          aria-current={!selectedType ? 'page' : undefined}
          className={`rounded-md px-3.5 py-2 text-sm font-semibold no-underline ${
            !selectedType
              ? 'bg-slate-200 text-slate-900'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          Wszystkie
        </Link>
        {ALL_CATEGORIES.map((cat) => (
          <Link
            key={cat}
            href={`/catalog/${cat}`}
            aria-current={selectedType === cat ? 'page' : undefined}
            className={`rounded-md px-3.5 py-2 text-sm font-semibold no-underline ${
              selectedType === cat
                ? 'bg-slate-200 text-slate-900'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            {CATEGORY_LABELS[cat]}
          </Link>
        ))}
      </nav>

      {products.length === 0 ? (
        <p>Brak produktów w wybranej kategorii.</p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <article
              key={product.id}
              className="flex flex-col justify-between rounded-lg border border-slate-300 bg-stone-100 p-4 text-slate-900"
            >
              <div>
                <div className="relative mb-2 h-36 w-full">
                  <Image
                    src={product.image}
                    alt={`Zdjęcie produktu ${product.name}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 240px"
                    className="object-contain"
                  />
                </div>
                <span className="text-xs font-bold text-slate-600 uppercase">
                  {product.type}
                </span>
                <h2 className="my-1 text-base font-bold">
                  <Link
                    href={`/catalog/${product.type}/${product.id}`}
                    className="text-slate-900 no-underline hover:underline"
                  >
                    {product.name}
                  </Link>
                </h2>
              </div>

              <div className="mt-3 space-y-1">
                <p className="text-lg font-bold">
                  {formatPrice(product.price)}
                </p>
                <p
                  className={`text-xs font-bold ${
                    product.amount > 0 ? 'text-green-700' : 'text-red-700'
                  }`}
                >
                  {product.amount > 0
                    ? `Dostępny (${product.amount} szt.)`
                    : 'Brak w magazynie'}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}