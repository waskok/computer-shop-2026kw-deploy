import Link from 'next/link';

export default function OrderNotFound() {
  return (
    <section className="error">
      <h1>Nie znaleziono zamówienia</h1>
      <p>
        Wybrane zamówienie nie istnieje albo nie należy do zalogowanego konta.
      </p>
      <p className="mt-4">
        <Link
          href="/order-history"
          className="inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white no-underline transition hover:bg-blue-500"
        >
          Wróć do historii zamówień
        </Link>
      </p>
    </section>
  );
}