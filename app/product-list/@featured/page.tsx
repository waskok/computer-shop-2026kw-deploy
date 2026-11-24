import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { repository } from '@/lib/repository';
import { formatPrice } from '@/lib/formatters';

export default async function FeaturedProductsSlot() {
  await connection();
  const available = await repository.getProducts({
    stock: 'available',
    sort: 'name',
  });
  const featured = available.slice(0, 3);

  return (
    <aside
      aria-label="Polecane produkty"
      className="rounded-xl border border-white/15 bg-white/5 p-4"
    >
      <h2 className="mt-0 mb-4 text-lg font-bold text-white">
        Polecane produkty
      </h2>

      {featured.length === 0 ? (
        <p className="m-0 text-sm text-slate-300">Brak polecanych produktów.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {featured.map((product) => (
            <li
              key={product.id}
              className="rounded-lg border border-slate-300 bg-stone-100 p-3 text-slate-900"
            >
              <Link
                href={`/product-list/${product.id}`}
                className="flex items-center gap-3 text-inherit no-underline focus-visible:outline-3 focus-visible:outline-blue-400"
              >
                <div className="relative h-12 w-12 shrink-0 rounded bg-white">
                  <Image
                    src={product.image}
                    alt={`Zdjęcie produktu ${product.name}`}
                    fill
                    sizes="48px"
                    className="object-contain p-0.5"
                  />
                </div>
                <div className="min-w-0">
                  <p className="m-0 text-sm leading-tight font-semibold">
                    {product.name}
                  </p>
                  <p className="mt-1 mb-0 text-xs font-bold text-slate-800">
                    {formatPrice(product.price)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}