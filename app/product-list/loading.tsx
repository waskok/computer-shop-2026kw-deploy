export default function ProductListLoading() {
  return (
    <section aria-busy="true" aria-live="polite" className="py-8 text-center">
      <p className="text-lg font-semibold text-slate-200">Ładowanie...</p>
    </section>
  );
}