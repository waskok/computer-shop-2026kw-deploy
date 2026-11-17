import Link from 'next/link';

export default function ProductNotFound() {
  return (
    <section className="error">
      <h1>404 – Nie znaleziono produktu</h1>
      <p>
        Produkt o podanym identyfikatorze nie istnieje lub identyfikator ma
        niepoprawny format.
      </p>
      <p style={{ marginTop: '2rem', display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link
          href="/product-list"
          style={{
            display: 'inline-block',
            padding: '0.75rem 1.5rem',
            backgroundColor: '#bcbcb7',
            color: '#181817',
            borderRadius: '4px',
            textDecoration: 'none',
            fontWeight: 'bold',
          }}
        >
          Wróć do katalogu
        </Link>
        <Link
          href="/"
          style={{
            display: 'inline-block',
            padding: '0.75rem 1.5rem',
            backgroundColor: '#334155',
            color: '#f8fafc',
            borderRadius: '4px',
            textDecoration: 'none',
            fontWeight: 'bold',
          }}
        >
          Strona główna
        </Link>
      </p>
    </section>
  );
}