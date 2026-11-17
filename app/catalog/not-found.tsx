import Link from 'next/link';

export default function CatalogNotFound() {
  return (
    <section className="error">
      <h1>404 – Nie znaleziono w katalogu</h1>
      <p>
        Podana kategoria, identyfikator lub ich kombinacja są nieprawidłowe.
      </p>
      <p className="mt-6">
        <Link
          href="/catalog"
          className="inline-block rounded bg-stone-300 px-5 py-2.5 font-bold text-slate-900 no-underline hover:bg-stone-200"
        >
          Wróć do /catalog
        </Link>
      </p>
    </section>
  );
}