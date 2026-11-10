import fs from 'fs';
import path from 'path';
import { Product, ProductType } from '../types/product';

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(2026);
const types: ProductType[] = ['cpu', 'gpu', 'ram', 'disk'];

const expandedNames: Record<ProductType, string[]> = {
  cpu: [
    'Procesor Intel Core i9-14900K',
    'Procesor Intel Core i7-14700K',
    'Procesor Intel Core i5-14600KF',
    'Procesor Intel Core i5-13400F',
    'Procesor AMD Ryzen 9 7950X3D',
    'Procesor AMD Ryzen 7 7800X3D',
    'Procesor AMD Ryzen 7 7700X',
    'Procesor AMD Ryzen 5 7600X',
    'Procesor AMD Ryzen 5 5600',
    'Procesor Intel Core Ultra 7 265K',
  ],
  gpu: [
    'Karta Graficzna NVIDIA GeForce RTX 4090 24GB',
    'Karta Graficzna NVIDIA GeForce RTX 4080 Super 16GB',
    'Karta Graficzna NVIDIA GeForce RTX 4070 Ti Super 16GB',
    'Karta Graficzna NVIDIA GeForce RTX 4070 Super 12GB',
    'Karta Graficzna NVIDIA GeForce RTX 4060 Ti 8GB',
    'Karta Graficzna AMD Radeon RX 7900 XTX 24GB',
    'Karta Graficzna AMD Radeon RX 7900 XT 20GB',
    'Karta Graficzna AMD Radeon RX 7800 XT 16GB',
    'Karta Graficzna AMD Radeon RX 7700 XT 12GB',
    'Karta Graficzna AMD Radeon RX 7600 8GB',
  ],
  ram: [
    'Pamięć RAM DDR5 64GB (2x32GB) 6000MHz CL30',
    'Pamięć RAM DDR5 32GB (2x16GB) 6400MHz CL32',
    'Pamięć RAM DDR5 32GB (2x16GB) 6000MHz CL30 RGB',
    'Pamięć RAM DDR5 16GB (2x8GB) 5600MHz CL36',
    'Pamięć RAM DDR4 32GB (2x16GB) 3600MHz CL16',
    'Pamięć RAM DDR4 16GB (2x8GB) 3600MHz CL18 RGB',
    'Pamięć RAM DDR4 16GB (2x8GB) 3200MHz CL16',
    'Pamięć RAM DDR5 96GB (2x48GB) 6800MHz CL34 High-End',
  ],
  disk: [
    'Dysk SSD NVMe 4TB M.2 PCIe 4.0 7300MB/s',
    'Dysk SSD NVMe 2TB M.2 PCIe 4.0 7000MB/s',
    'Dysk SSD NVMe 1TB M.2 PCIe 4.0 5000MB/s',
    'Dysk SSD NVMe 500GB M.2 PCIe 3.0',
    'Dysk SSD SATA 2TB 2.5 cala 560MB/s',
    'Dysk SSD SATA 1TB 2.5 cala 550MB/s',
    'Dysk HDD 8TB 3.5 cala SATA III 7200RPM',
    'Dysk HDD 4TB Enterprise 3.5 cala SATA III',
    'Dysk SSD NVMe 2TB PCIe 5.0 12000MB/s Ultra',
  ],
};

export function generateProducts(): Product[] {
  const products: Product[] = [];
  const usedCodes = new Set<string>();

  for (let i = 1; i <= 100; i++) {
    const type = types[(i - 1) % types.length];
    const categoryModels = expandedNames[type];
    let name = categoryModels[Math.floor(random() * categoryModels.length)];

    if (i === 1) name = 'alfa';
    if (i === 2) name = 'ALFA';
    if (i === 3) name = 'Beta';
    if (i === 4) name = 'Zeta';
    if (i === 5) name = 'Alfa';
    if (i === 6) name = 'Łącznik';
    if (i === 15) name = 'Karta Graficzna NVIDIA GeForce RTX 4070 Super 12GB';
    if (i === 28) name = 'Karta Graficzna NVIDIA GeForce RTX 4070 Super 12GB';
    if (i === 42) name = 'Procesor AMD Ryzen 7 7800X3D';

    let code = '';
    do {
      code = Array.from({ length: 10 }, () =>
        String.fromCharCode(65 + Math.floor(random() * 26))
      ).join('');
    } while (usedCodes.has(code));
    usedCodes.add(code);

    const amount = i % 7 === 0 ? 0 : Math.floor(random() * 45) + 1;

    const price = Math.floor(random() * 690000) + 9900;

    const month = String(Math.floor(random() * 12) + 1).padStart(2, '0');
    const day = String(Math.floor(random() * 28) + 1).padStart(2, '0');
    const hour = String(Math.floor(random() * 24)).padStart(2, '0');
    const minute = String(Math.floor(random() * 60)).padStart(2, '0');
    const date = `2026-${month}-${day}T${hour}:${minute}:00.000Z`;

    products.push({
      id: i,
      code,
      name,
      type,
      price,
      amount,
      description: `Podzespół ${name} z kategorii ${type.toUpperCase()}. `,
      date,
      image: `/images/products/${type}.webp`,
    });
  }

  return products;
}

if (require.main === module) {
  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const products = generateProducts();
  fs.writeFileSync(
    path.join(dataDir, 'products.json'),
    JSON.stringify(products, null, 2),
    'utf-8'
  );

  console.log('Wygenerowano 100 produktów w pliku data/products.json');
}