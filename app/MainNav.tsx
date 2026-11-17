'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getNavAriaCurrent } from '@/lib/navigation';

const NAV_ITEMS = [
  { href: '/', label: 'Strona Główna' },
  { href: '/product-list', label: 'Lista produktów' },
  { href: '/catalog', label: 'Katalog' },
  { href: '/basket', label: 'Koszyk' },
  { href: '/order-history', label: 'Historia zamówień' },
  { href: '/about', label: 'O projekcie' },
] as const;

export default function MainNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Nawigacja główna">
      <ul>
        {NAV_ITEMS.map(({ href, label }) => {
          const ariaCurrent = getNavAriaCurrent(pathname, href);

          return (
            <li key={href}>
              <Link
                href={href}
                className={ariaCurrent ? 'active' : undefined}
                aria-current={ariaCurrent}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}