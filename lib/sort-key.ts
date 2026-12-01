export function computeNameSortKey(name: string): string {
  return name.normalize('NFC').toLowerCase().normalize('NFC');
}

export function getSortKeyBuffer(name: string): Buffer {
  return Buffer.from(computeNameSortKey(name), 'utf-8');
}