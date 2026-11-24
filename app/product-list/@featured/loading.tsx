export default function FeaturedProductsLoading() {
  return (
    <aside
      aria-busy="true"
      aria-live="polite"
      className="rounded-xl border border-white/15 bg-white/5 p-4"
    >
      <h2 className="mt-0 mb-4 text-lg font-bold text-white">
        Polecane produkty
      </h2>
      <p className="m-0 text-sm text-slate-300">Ładowanie...</p>
    </aside>
  );
}