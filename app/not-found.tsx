import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="error">
      <h1>404 – Nie znaleziono zasobu</h1>
      <p>Strona o podanym adresie URL nie istnieje w naszym sklepie.</p>
      <p style={{ marginTop: '2rem' }}>
        <Link
          href="/"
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
          Wróć na stronę główną
        </Link>
      </p>
    </section>
  );
}