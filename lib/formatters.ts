export function formatPrice(priceInGrosze: number | bigint | string): string {
  const grosze =
    typeof priceInGrosze === 'bigint'
      ? priceInGrosze
      : typeof priceInGrosze === 'string'
        ? BigInt(priceInGrosze)
        : BigInt(Math.trunc(priceInGrosze));

  const negative = grosze < BigInt(0);
  const abs = negative ? -grosze : grosze;
  const zloty = abs / BigInt(100);
  const rest = abs % BigInt(100);
  const formattedZloty = new Intl.NumberFormat('pl-PL').format(zloty);
  const formattedRest = rest.toString().padStart(2, '0');
  return `${negative ? '-' : ''}${formattedZloty},${formattedRest}\u00A0zł`;
}

export function formatDate(isoDate: string): string {
  return `${new Intl.DateTimeFormat('pl-PL', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(new Date(isoDate))} UTC`;
}