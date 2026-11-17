export function formatPrice(priceInGrosze: number): string {
  const pln = priceInGrosze / 100;
  return new Intl.NumberFormat('pl-PL', {
    style: 'currency',
    currency: 'PLN',
  }).format(pln);
}

export function formatDate(isoDate: string): string {
  return `${new Intl.DateTimeFormat('pl-PL', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(new Date(isoDate))} UTC`;
}