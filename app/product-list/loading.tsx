export default function ProductListLoading() {
  return (
    <section aria-busy="true" aria-live="polite" style={{ padding: '2rem 0', textAlign: 'center' }}>
      <h2>Ładowanie katalogu produktów...</h2>
      <p>Proszę czekać, trwa pobieranie danych.</p>
    </section>
  );
}