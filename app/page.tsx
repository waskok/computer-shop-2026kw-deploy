import Image from 'next/image';
import Link from 'next/link';

export default function HomePage() {
  return (
    <div id="home">
      <Image
        src="/politechnika-krakowska-logo.svg"
        alt="Logo Politechniki Krakowskiej"
        width={160}
        height={160}
      />
      <h1>Sklep Komputerowy 2026</h1>
      <p>
        Laboratorium 06 – Podstawy architektury i routingu w Next.js
        <br />
        Autor: Klaudiusz Waśko K05
      </p>
      <Link href="/product-list">Przejdź do katalogu produktów</Link>
    </div>
  );
}