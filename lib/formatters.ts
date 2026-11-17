export function formatPrice(priceInGrosze: number): string {
  const pln = priceInGrosze / 100;
  return new Intl.NumberFormat('pl-PL', {
    style: 'currency',
    currency: 'PLN',
  }).format(pln);
}