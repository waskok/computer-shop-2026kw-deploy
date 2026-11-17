import type { Metadata } from 'next';
import Link from 'next/link';
import './global.css';
import LayoutStateExperiment from './LayoutStateExperiment';

export const metadata: Metadata = {
  title: 'Sklep Komputerowy 2026',
  description: 'Lab06',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pl">
      <body>
        <div id="page">
          <header id="main-header">
            <div id="logo">
              <Link href="/">Sklep Komputerowy</Link>
            </div>
            <nav>
              <ul>
                <li>
                  <Link href="/">Strona Główna</Link>
                </li>
                <li>
                  <Link href="/product-list">Katalog</Link>
                </li>
                <li>
                  <Link href="/basket">Koszyk</Link>
                </li>
                <li>
                  <Link href="/order-history">Historia zamówień</Link>
                </li>
                <li>
                  <Link href="/about">O projekcie</Link>
                </li>
              </ul>
            </nav>
          </header>

          <main>{children}</main>

          <footer style={{ marginTop: '3rem', textAlign: 'center', opacity: 0.85 }}>
            <LayoutStateExperiment />
            <p>&copy; 2026 Sklep Komputerowy. Politechnika Krakowska.</p>
          </footer>
        </div>
      </body>
    </html>
  );
}