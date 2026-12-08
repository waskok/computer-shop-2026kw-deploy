import type { Metadata } from 'next';
import Link from 'next/link';
import './global.css';
import MainNav from './MainNav';
import AuthNavControls from './AuthNavControls';

export const metadata: Metadata = {
  title: 'Sklep Komputerowy 2026',
  description: 'Lab10 – wdrożenie produkcyjne',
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
            <MainNav />
            <AuthNavControls />
          </header>

          <main>{children}</main>

          <footer style={{ marginTop: '3rem', textAlign: 'center', opacity: 0.85 }}>
            <p>&copy; 2026 Sklep Komputerowy. Politechnika Krakowska &bull; Lab 10.</p>
          </footer>
        </div>
      </body>
    </html>
  );
}