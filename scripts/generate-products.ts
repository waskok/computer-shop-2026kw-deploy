import fs from 'fs';
import path from 'path';
import { Product, ProductType } from '../types/product';

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(2026);
const types: ProductType[] = ['cpu', 'gpu', 'ram', 'disk'];
const codeChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

interface ModelTemplate {
  name: string;
  spec: string;
  minPricePln: number;
  maxPricePln: number;
}

const catalogTemplates: Record<ProductType, ModelTemplate[]> = {
  cpu: [
    { name: 'Procesor AMD Ryzen 7 7800X3D BOX', spec: '8 rdzeni, 16 wątków, pamięć 3D V-Cache 96MB, gniazdo AM5', minPricePln: 1650, maxPricePln: 1950 },
    { name: 'Procesor AMD Ryzen 9 7950X3D BOX', spec: '16 rdzeni, 32 wątki, taktowanie do 5.7 GHz, architektura Zen 4', minPricePln: 2600, maxPricePln: 3100 },
    { name: 'Procesor AMD Ryzen 5 7600X Tray', spec: '6 rdzeni, 12 wątków, odblokowany mnożnik, wysoka wydajność w grach', minPricePln: 850, maxPricePln: 1050 },
    { name: 'procesor amd ryzen 5 7600x tray', spec: '6 rdzeni, 12 wątków, wersja OEM bez chłodzenia pudełkowego', minPricePln: 820, maxPricePln: 990 },
    { name: 'PROCESOR AMD RYZEN 5 7600X TRAY', spec: '6 rdzeni, 12 wątków, seria 7000 pod podstawkę AM5, TDP 105W', minPricePln: 830, maxPricePln: 1020 },
    { name: 'Procesor AMD Ryzen 5 5600 BOX', spec: '6 rdzeni, 12 wątków, gniazdo AM4, w zestawie chłodzenie Wraith Stealth', minPricePln: 480, maxPricePln: 620 },
    { name: 'Procesor AMD Ryzen 7 5700X3D OEM', spec: '8 rdzeni, 16 wątków, powiększona pamięć podręczna L3 dla graczy', minPricePln: 880, maxPricePln: 1050 },
    { name: 'Procesor AMD Ryzen 9 9900X BOX', spec: '12 rdzeni, 24 wątki, nowa generacja Zen 5, obsługa DDR5 i PCIe 5.0', minPricePln: 2100, maxPricePln: 2450 },
    { name: 'Procesor AMD Ryzen 7 9700X BOX', spec: '8 rdzeni, 16 wątków, niskie zużycie energii TDP 65W, gniazdo AM5', minPricePln: 1450, maxPricePln: 1750 },
    { name: 'Procesor Intel Core i9-14900K BOX', spec: '24 rdzenie (8P+16E), 32 wątki, taktowanie Turbo do 6.0 GHz, LGA1700', minPricePln: 2400, maxPricePln: 2850 },
    { name: 'Procesor Intel Core i7-14700K BOX', spec: '20 rdzeni (8P+12E), 28 wątków, zintegrowany układ graficzny UHD 770', minPricePln: 1750, maxPricePln: 2050 },
    { name: 'Procesor Intel Core i5-14600KF BOX', spec: '14 rdzeni (6P+8E), 20 wątków, odblokowany mnożnik, brak iGPU', minPricePln: 1150, maxPricePln: 1400 },
    { name: 'Procesor Intel Core i5-13400F BOX', spec: '10 rdzeni (6P+4E), 16 wątków, energooszczędny układ z chłodzeniem', minPricePln: 680, maxPricePln: 850 },
    { name: 'Procesor Intel Core i3-14100F BOX', spec: '4 rdzenie, 8 wątków, budżetowy układ do zestawów biurowych i domowych', minPricePln: 390, maxPricePln: 490 },
    { name: 'Procesor Intel Core Ultra 9 285K BOX', spec: '24 rdzenie Arrow Lake, podstawka LGA1851, wbudowany akcelerator NPU', minPricePln: 2700, maxPricePln: 3150 },
    { name: 'Procesor Intel Core Ultra 7 265K BOX', spec: '20 rdzeni, wysoka kultura pracy i wydajność wielowątkowa, LGA1851', minPricePln: 1850, maxPricePln: 2150 },
    { name: 'Procesor Intel Core Ultra 5 245KF BOX', spec: '14 rdzeni nowej generacji, obsługa szybkich pamięci DDR5 CUDIMM', minPricePln: 1300, maxPricePln: 1550 },
    { name: 'Procesor AMD Ryzen 5 8600G APU', spec: '6 rdzeni, zintegrowana grafika Radeon 760M oraz jednostka Ryzen AI', minPricePln: 780, maxPricePln: 950 },
    { name: 'Procesor AMD Ryzen 7 8700G APU', spec: '8 rdzeni, 16 wątków, wydajny układ graficzny Radeon 780M', minPricePln: 1150, maxPricePln: 1390 },
    { name: 'Procesor AMD Ryzen Threadripper 7960X', spec: '24 rdzenie, 48 wątków, profesjonalna jednostka do stacji roboczych sTR5', minPricePln: 6200, maxPricePln: 6900 },
    { name: 'Procesor Intel Core i7-13700F OEM', spec: '16 rdzeni, 24 wątki, stabilna praca w aplikacjach projektowych CAD', minPricePln: 1450, maxPricePln: 1690 },
    { name: 'Procesor AMD Ryzen 9 7900 BOX', spec: '12 rdzeni, 24 wątki, energooszczędny profil 65W z chłodzeniem Wraith Prism', minPricePln: 1600, maxPricePln: 1850 },
    { name: 'Procesor Intel Core i5-12400F BOX', spec: '6 rdzeni, 12 wątków, sprawdzona jednostka Alder Lake pod LGA1700', minPricePln: 450, maxPricePln: 560 },
    { name: 'Układ obliczeniowy AMD EPYC 4344P', spec: '8 rdzeni serwerowych z obsługą pamięci ECC, wysoka niezawodność pracy', minPricePln: 1550, maxPricePln: 1890 },
    { name: 'Procesor AMD Ryzen 5 9600X BOX', spec: '6 rdzeni, 12 wątków, taktowanie Boost 5.4 GHz, architektura Zen 5', minPricePln: 1150, maxPricePln: 1350 },
  ],
  gpu: [
    { name: 'Karta Graficzna NVIDIA GeForce RTX 4090 24GB OC', spec: 'Pamięć GDDR6X 384-bit, trzyslotowe chłodzenie powietrzne, DLSS 3.5', minPricePln: 7800, maxPricePln: 9200 },
    { name: 'Karta Graficzna NVIDIA GeForce RTX 4080 Super 16GB', spec: 'Wydajne chłodzenie z komorą parową, sprzętowy Ray Tracing 3. generacji', minPricePln: 4500, maxPricePln: 5200 },
    { name: 'Karta Graficzna NVIDIA GeForce RTX 4070 Ti Super 16GB', spec: 'Magistrala 256-bit, półpasywny tryb pracy wentylatorów, złącze 16-pin', minPricePln: 3600, maxPricePln: 4200 },
    { name: 'Karta Graficzna NVIDIA GeForce RTX 4070 Super 12GB', spec: 'Kompaktowa konstrukcja dwuwentylatorowa, idealna do rozdzielczości 1440p', minPricePln: 2650, maxPricePln: 3100 },
    { name: 'Karta Graficzna NVIDIA GeForce RTX 4060 Ti 16GB JetStream', spec: 'Powiększona pamięć VRAM do pracy z modelami AI i teksturami 4K', minPricePln: 2100, maxPricePln: 2450 },
    { name: 'Karta Graficzna NVIDIA GeForce RTX 4060 Ti 8GB Twin Edge', spec: 'Niski pobór mocy, obsługa kodera AV1 oraz generatora klatek DLSS', minPricePln: 1750, maxPricePln: 2000 },
    { name: 'Karta Graficzna NVIDIA GeForce RTX 4060 8GB WindForce', spec: 'Cichy układ chłodzenia, niewielka długość pasująca do obudów mITX', minPricePln: 1350, maxPricePln: 1590 },
    { name: 'Karta Graficzna AMD Radeon RX 7900 XTX 24GB Nitro+', spec: 'Flagowy układ RDNA 3, masywny radiator i podświetlenie ARGB', minPricePln: 4300, maxPricePln: 4950 },
    { name: 'Karta Graficzna AMD Radeon RX 7900 XT 20GB Pulse', spec: 'Wysoka wydajność w rasteryzacji 4K, obsługa DisplayPort 2.1', minPricePln: 3300, maxPricePln: 3800 },
    { name: 'Karta Graficzna AMD Radeon RX 7900 GRE 16GB Fighter', spec: 'Znakomity stosunek ceny do wydajności w rozdzielczości WQHD', minPricePln: 2450, maxPricePln: 2800 },
    { name: 'Karta Graficzna AMD Radeon RX 7800 XT 16GB Hellhound', spec: 'Podwójny BIOS (Silent/OC), ciche łożyska kulkowe wentylatorów', minPricePln: 2150, maxPricePln: 2500 },
    { name: 'Karta Graficzna AMD Radeon RX 7700 XT 12GB Pure', spec: 'Biała obudowa chłodzenia i metalowy backplate usztywniający laminat', minPricePln: 1850, maxPricePln: 2150 },
    { name: 'Karta Graficzna AMD Radeon RX 7600 XT 16GB Gaming OC', spec: 'Trzy wentylatory, 16GB pamięci GDDR6 do nowoczesnych gier', minPricePln: 1450, maxPricePln: 1700 },
    { name: 'Karta Graficzna AMD Radeon RX 7600 8GB Challenger', spec: 'Ekonomiczna karta do płynnej rozgrywki w Full HD 1080p', minPricePln: 1120, maxPricePln: 1300 },
    { name: 'Karta Graficzna Intel Arc A770 16GB Limited Edition', spec: 'Sprzętowe wsparcie XeSS i dekodowania wideo, 16GB pamięci GDDR6', minPricePln: 1350, maxPricePln: 1600 },
    { name: 'Karta Graficzna Intel Arc A750 8GB Challenger OC', spec: 'Dwa wentylatory, nowoczesne wyjścia obrazu HDMI 2.1 i DP 2.0', minPricePln: 950, maxPricePln: 1150 },
    { name: 'Karta Graficzna Intel Arc B580 12GB Battlemage', spec: 'Nowa architektura Xe2, 12GB pamięci VRAM na szynie 192-bit', minPricePln: 1200, maxPricePln: 1450 },
    { name: 'Karta Graficzna NVIDIA GeForce RTX 3060 12GB Ventus 2X', spec: 'Popularny układ z 12GB pamięci GDDR6 do pracy i rozrywki', minPricePln: 1190, maxPricePln: 1380 },
    { name: 'Karta Graficzna AMD Radeon RX 6600 8GB Eagle', spec: 'Niskie zapotrzebowanie na energię, trzy wentylatory chłodzące', minPricePln: 890, maxPricePln: 1050 },
    { name: 'Akcelerator graficzny NVIDIA RTX 4000 Ada 20GB', spec: 'Jednoslotowa karta profesjonalna z pamięcią ECC do stacji roboczych', minPricePln: 5800, maxPricePln: 6600 },
    { name: 'Łącznik mostka NVIDIA NVLink 4-Slot dla kart RTX', spec: 'Sztywny mostek komunikacyjny o wysokiej przepustowości dla układów GPU', minPricePln: 350, maxPricePln: 520 },
    { name: 'karta graficzna amd radeon rx 7800 xt 16gb hellhound', spec: 'Wersja bulk z fabrycznie podniesionym zegarem rdzenia Boost', minPricePln: 2100, maxPricePln: 2420 },
    { name: 'KARTA GRAFICZNA AMD RADEON RX 7800 XT 16GB HELLHOUND', spec: 'Wydajny układ chłodzenia z podświetleniem LED w kolorze lodowego błękitu', minPricePln: 2180, maxPricePln: 2490 },
    { name: 'Karta Graficzna NVIDIA GeForce RTX 4070 12GB ProArt', spec: 'Elegancka, stonowana stylistyka dla twórców treści i montażystów wideo', minPricePln: 2550, maxPricePln: 2900 },
    { name: 'Karta Graficzna NVIDIA GeForce RTX 4080 Super 16GB Suprim X', spec: 'Szczotkowane aluminium, najwyższa kultura pracy pod pełnym obciążeniem', minPricePln: 4900, maxPricePln: 5500 },
  ],
  ram: [
    { name: 'Pamięć RAM DDR5 64GB (2x32GB) 6000MHz CL30 Kingston Fury Beast', spec: 'Niskoprofilowe radiatory aluminiowe, obsługa profili AMD EXPO oraz Intel XMP 3.0', minPricePln: 890, maxPricePln: 1120 },
    { name: 'Pamięć RAM DDR5 32GB (2x16GB) 6000MHz CL30 Goodram IRDM Black', spec: 'Polska pamięć na wyselekcjonowanych kościach Hynix A-Die, niskie opóźnienia', minPricePln: 440, maxPricePln: 550 },
    { name: 'Pamięć RAM DDR5 32GB (2x16GB) 6400MHz CL32 G.Skill Trident Z5 RGB', spec: 'Efektowna listwa świetlna ARGB, wysoka przepustowość dla platform Intel i AMD', minPricePln: 510, maxPricePln: 640 },
    { name: 'Pamięć RAM DDR5 32GB (2x16GB) 7200MHz CL34 Patriot Viper Venom', spec: 'Ekstremalne taktowanie dla entuzjastów podkręcania, czujnik temperatury PMIC', minPricePln: 580, maxPricePln: 720 },
    { name: 'Pamięć RAM DDR5 16GB (2x8GB) 5600MHz CL36 Corsair Vengeance', spec: 'Stabilny zestaw dwukanałowy z czarnym radiatorem odprowadzającym ciepło', minPricePln: 260, maxPricePln: 340 },
    { name: 'Pamięć RAM DDR5 96GB (2x48GB) 6400MHz CL32 Corsair Dominator Titanium', spec: 'Moduły niebinarne o ogromnej pojemności do wirtualizacji i obróbki wideo 8K', minPricePln: 1650, maxPricePln: 1980 },
    { name: 'Pamięć RAM DDR5 48GB (2x24GB) 6800MHz CL34 Lexar Ares RGB', spec: 'Kości nowej generacji 24Gb z wbudowaną korekcją błędów On-Die ECC', minPricePln: 720, maxPricePln: 880 },
    { name: 'Pamięć RAM DDR4 32GB (2x16GB) 3600MHz CL16 Kingston Fury Renegade', spec: 'Ciasne timingi CL16, masywny ciemnoszary radiator o niskim profilu', minPricePln: 330, maxPricePln: 420 },
    { name: 'Pamięć RAM DDR4 32GB (2x16GB) 3200MHz CL16 G.Skill Aegis', spec: 'Ekonomiczny zestaw o dużej pojemności do rozbudowy starszych komputerów', minPricePln: 260, maxPricePln: 330 },
    { name: 'Pamięć RAM DDR4 16GB (2x8GB) 3600MHz CL18 Lexar Thor White', spec: 'Śnieżnobiały radiator z aluminium, pełna kompatybilność z Ryzen 5000', minPricePln: 165, maxPricePln: 220 },
    { name: 'Pamięć RAM DDR4 16GB (2x8GB) 3200MHz CL16 Goodram IRDM X', spec: 'Niezawodna pamięć operacyjna produkowana w Polsce, wieczysta gwarancja', minPricePln: 145, maxPricePln: 195 },
    { name: 'pamięć ram ddr5 32gb (2x16gb) 6000mhz cl30 goodram irdm black', spec: 'Zestaw dual-channel testowany w komorach klimatycznych, napięcie 1.35V', minPricePln: 430, maxPricePln: 540 },
    { name: 'PAMIĘĆ RAM DDR5 32GB (2x16GB) 6000MHZ CL30 GOODRAM IRDM BLACK', spec: 'Matowe wykończenie radiatora, natychmiastowa aktywacja profilu EXPO', minPricePln: 445, maxPricePln: 560 },
    { name: 'Pamięć RAM SODIMM DDR5 32GB (2x16GB) 5600MHz CL40 Crucial', spec: 'Zestaw do laptopów i komputerów Mini PC, niskie napięcie zasilania 1.1V', minPricePln: 390, maxPricePln: 480 },
    { name: 'Pamięć RAM SODIMM DDR4 16GB (1x16GB) 3200MHz CL22 Samsung', spec: 'Pojedyncza kość pamięci do szybkiej rozbudowy notebooka biurowego', minPricePln: 140, maxPricePln: 185 },
    { name: 'Pamięć RAM DDR5 128GB (4x32GB) 5600MHz CL40 Kingston Server Premier', spec: 'Czterokanałowy zestaw o zwiększonej stabilności do ciągłej pracy 24/7', minPricePln: 1950, maxPricePln: 2350 },
    { name: 'Pamięć RAM DDR5 32GB (2x16GB) 8000MHz CL38 TeamGroup T-Force Delta', spec: 'Selektowane moduły CUDIMM z wbudowanym sterownikiem zegara CKD', minPricePln: 820, maxPricePln: 990 },
    { name: 'Pamięć RAM DDR4 64GB (2x32GB) 3600MHz CL18 Corsair Vengeance LPX', spec: 'Maksymalna pojemność dla dwugniazdowych płyt głównych standardu DDR4', minPricePln: 560, maxPricePln: 680 },
    { name: 'Kość pamięci RAM DDR5 16GB (1x16GB) 6000MHz CL36 Patriot Signature', spec: 'Pojedynczy moduł pozwalający na łatwą rozbudowę do 32GB w przyszłości', minPricePln: 210, maxPricePln: 270 },
    { name: 'Pamięć RAM DDR5 32GB (2x16GB) 6000MHz CL28 G.Skill Trident Z5 Royal Neo', spec: 'Krystaliczna listwa świetlna i polerowany radiator, ultraniskie opóźnienie CL28', minPricePln: 690, maxPricePln: 840 },
    { name: 'Pamięć RAM DDR5 64GB (2x32GB) 6400MHz CL32 ADATA XPG Lancer Blade', spec: 'Smukła konstrukcja niekolidująca z dużymi dwuwieżowymi chłodzeniami CPU', minPricePln: 920, maxPricePln: 1150 },
    { name: 'Pamięć RAM DDR4 16GB (2x8GB) 4000MHz CL18 Patriot Viper Steel', spec: 'Wysoko taktowany zestaw DDR4 dla zaawansowanych konfiguracji sprzętowych', minPricePln: 210, maxPricePln: 275 },
    { name: 'Pamięć RAM ECC DDR5 32GB 4800MHz CL40 Micron Server', spec: 'Pamięć serwerowa z pełną sprzętową korekcją błędów wielobitowych ECC', minPricePln: 620, maxPricePln: 780 },
    { name: 'Pamięć RAM DDR5 32GB (2x16GB) 6000MHz CL30 Silicon Power XPOWER Zenith', spec: 'Wysoka stabilność sygnału dzięki 10-warstwowej płytce drukowanej PCB', minPricePln: 420, maxPricePln: 510 },
    { name: 'Pamięć RAM DDR5 48GB (2x24GB) 7200MHz CL36 TeamGroup T-Create Expert', spec: 'Stworzona dla profesjonalistów pracujących w środowiskach 3D oraz CAD', minPricePln: 790, maxPricePln: 940 },
  ],
  disk: [
    { name: 'Dysk SSD NVMe 2TB Samsung 990 PRO M.2 PCIe 4.0', spec: 'Odczyt do 7450 MB/s, zapis do 6900 MB/s, autorski kontroler i bufor DRAM', minPricePln: 680, maxPricePln: 820 },
    { name: 'Dysk SSD NVMe 1TB Kingston KC3000 M.2 PCIe 4.0', spec: 'Kości 3D TLC NAND, niskoprofilowy radiator grafenowo-aluminiowy, 7000 MB/s', minPricePln: 360, maxPricePln: 450 },
    { name: 'Dysk SSD NVMe 4TB Lexar NM790 M.2 PCIe 4.0', spec: 'Ogromna pojemność na bibliotekę gier i projekty wideo, odczyt 7400 MB/s', minPricePln: 1050, maxPricePln: 1280 },
    { name: 'Dysk SSD NVMe 2TB WD Black SN850X M.2 z radiatorem', spec: 'Fabryczny radiator z podświetleniem, tryb Game Mode 2.0, 7300 MB/s', minPricePln: 690, maxPricePln: 840 },
    { name: 'Dysk SSD NVMe 2TB Crucial T705 M.2 PCIe 5.0 Ultra', spec: 'Najnowszy interfejs PCIe Gen5 x4, zawrotna prędkość odczytu do 14500 MB/s', minPricePln: 1350, maxPricePln: 1650 },
    { name: 'Dysk SSD NVMe 1TB WD Blue SN580 M.2 PCIe 4.0', spec: 'Technologia nCache 4.0, niski pobór energii idealny również do laptopów', minPricePln: 260, maxPricePln: 330 },
    { name: 'Dysk SSD NVMe 500GB Goodram PX600 M.2 PCIe 4.0', spec: 'Szybki nośnik systemowy polskiej marki, prędkość odczytu do 4700 MB/s', minPricePln: 165, maxPricePln: 215 },
    { name: 'Dysk SSD NVMe 2TB ADATA Legend 960 Max M.2', spec: 'Masywny żebrowany radiator obniżający temperaturę pracy o 20 stopni', minPricePln: 590, maxPricePln: 710 },
    { name: 'Dysk SSD SATA 2TB Crucial MX500 2.5 cala', spec: 'Klasyczny interfejs SATA III 6 Gb/s, sprzętowe szyfrowanie AES 256-bit i DRAM', minPricePln: 560, maxPricePln: 680 },
    { name: 'Dysk SSD SATA 1TB Samsung 870 EVO 2.5 cala', spec: 'Wysoka żywotność 600 TBW, sprawdzony kontroler MKX i kości V-NAND', minPricePln: 340, maxPricePln: 420 },
    { name: 'Dysk SSD SATA 512GB Goodram CX400 Gen.2 2.5 cala', spec: 'Przystępny cenowo nośnik do przyspieszenia starszego komputera lub konsoli', minPricePln: 135, maxPricePln: 175 },
    { name: 'Dysk HDD 4TB Seagate IronWolf NAS 3.5 cala SATA III', spec: 'Przystosowany do pracy ciągłej w serwerach NAS, technologia AgileArray', minPricePln: 490, maxPricePln: 590 },
    { name: 'Dysk HDD 8TB WD Red Plus 3.5 cala CMR 7200RPM', spec: 'Tradycyjny zapis magnetyczny CMR bez spadków prędkości, 256MB cache', minPricePln: 860, maxPricePln: 1020 },
    { name: 'Dysk HDD 12TB Toshiba MG07 Enterprise 3.5 cala', spec: 'Wypełniony helem dysk klasy korporacyjnej o wytrzymałości 550 TB rocznie', minPricePln: 1150, maxPricePln: 1380 },
    { name: 'Dysk HDD 2TB Seagate BarraCuda 3.5 cala 7200RPM', spec: 'Uniwersalny magazyn danych na zdjęcia, filmy i kopie zapasowe', minPricePln: 260, maxPricePln: 320 },
    { name: 'Nośnik zewnętrzny SSD 2TB Samsung T7 Shield USB-C', spec: 'Gumowana obudowa odporna na upadki i pył IP65, transfer do 1050 MB/s', minPricePln: 670, maxPricePln: 790 },
    { name: 'Nośnik zewnętrzny SSD 1TB SanDisk Extreme Portable', spec: 'Karabińczyk do przypięcia przy plecaku, szybkie złącze USB 3.2 Gen 2', minPricePln: 420, maxPricePln: 520 },
    { name: 'dysk ssd nvme 2tb samsung 990 pro m.2 pcie 4.0', spec: 'Wersja OEM w opakowaniu antystatycznym, najnowszy firmware kontrolera', minPricePln: 660, maxPricePln: 790 },
    { name: 'DYSK SSD NVME 2TB SAMSUNG 990 PRO M.2 PCIE 4.0', spec: 'Wydajny nośnik półprzewodnikowy zgodny z konsolą PlayStation 5 i PC', minPricePln: 690, maxPricePln: 830 },
    { name: 'Dysk SSD NVMe 1TB Patriot Viper VP4300 Lite M.2', spec: 'Odczyt do 7400 MB/s, ultracienki rozpraszacz ciepła z grafenu', minPricePln: 310, maxPricePln: 390 },
    { name: 'Dysk SSD NVMe 4TB Kingston Fury Renegade M.2', spec: 'Ekstremalna wytrzymałość 4000 TBW dla najbardziej wymagających zastosowań', minPricePln: 1450, maxPricePln: 1720 },
    { name: 'Dysk SSD NVMe 1TB Corsair MP600 Core Mini M.2 2230', spec: 'Krótki format M.2 2230 dedykowany do konsol przenośnych i ultrabooków', minPricePln: 350, maxPricePln: 440 },
    { name: 'Dysk HDD 18TB Seagate Exos X18 3.5 cala SATA III', spec: 'Serwerowy dysk o wysokiej gęstości zapisu do macierzy dyskowych RAID', minPricePln: 1550, maxPricePln: 1850 },
    { name: 'Dysk SSD NVMe 2TB Kioxia Exceria Plus G3 M.2', spec: 'Japońskie kości pamięci BiCS FLASH TLC, wysoka kultura pracy', minPricePln: 480, maxPricePln: 580 },
    { name: 'Dysk SSD NVMe 1TB MSI Spatium M480 PRO M.2', spec: 'Zintegrowany bufor DRAM DDR4 i wysoka prędkość losowego odczytu IOPS', minPricePln: 350, maxPricePln: 430 },
  ],
};

export function generateProducts(): Product[] {
  const products: Product[] = [];
  const usedCodes = new Set<string>();

  for (let i = 1; i <= 100; i++) {
    const type = types[(i - 1) % types.length];
    const templates = catalogTemplates[type];
    const templateIndex = Math.floor((i - 1) / types.length) % templates.length;
    let selected = templates[templateIndex];

    // Celowe duplikaty nazw z różnymi ID (wymaganie z punktu 4 instrukcji)
    if (i === 90) {
      selected = catalogTemplates.gpu[3]; // 'Karta Graficzna NVIDIA GeForce RTX 4070 Super 12GB' (identyczna jak dla id=14)
    }
    if (i === 97) {
      selected = catalogTemplates.cpu[0]; // 'Procesor AMD Ryzen 7 7800X3D BOX' (identyczna jak dla id=1)
    }

    let code = '';
    do {
      code = Array.from(
        { length: 10 },
        () => codeChars[Math.floor(random() * codeChars.length)]
      ).join('');
    } while (usedCodes.has(code));
    usedCodes.add(code);

    // Co 7. produkt oraz wybrane pozycje mają stan magazynowy 0
    const amount = i % 7 === 0 ? 0 : Math.floor(random() * 45) + 1;

    // Realistyczna cena w groszach (np. 165099 = 1 650,99 zł)
    const basePln =
      selected.minPricePln +
      Math.floor(random() * (selected.maxPricePln - selected.minPricePln + 1));
    const groszePart = random() > 0.4 ? 99 : Math.floor(random() * 100);
    const price = basePln * 100 + groszePart;

    const month = String(Math.floor(random() * 12) + 1).padStart(2, '0');
    const day = String(Math.floor(random() * 28) + 1).padStart(2, '0');
    const hour = String(Math.floor(random() * 24)).padStart(2, '0');
    const minute = String(Math.floor(random() * 60)).padStart(2, '0');
    const second = String(Math.floor(random() * 60)).padStart(2, '0');
    const date = `2026-${month}-${day}T${hour}:${minute}:${second}.000Z`;

    products.push({
      id: i,
      code,
      name: selected.name,
      type,
      price,
      amount,
      description: `${selected.spec}. Kod katalogowy: ${code}.`,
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