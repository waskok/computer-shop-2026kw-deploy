# Sklep Komputerowy – Lab 06

Autor: Klaudiusz Waśko K05 

## 1. Środowisko
* Node.js: `v24.19.0` 
* npm: `11.6.1`
* Next.js: `16.3.8`
* React / React DOM: `19.2.8`
* TypeScript: `5.9.3`
* ESLint: `9.39.5`
* tsx: `4.23.15`

## 2. Uruchomienie i weryfikacja
```bash
npm ci
npm run generate-data
npm run lint
npm run test
npm run build
npm run start
```
**Wynik sprawdzeń:** `lint` (0 błędów), `test` - wszystkie testy zaliczone, `build` oraz `start` działają poprawnie - sprawdzono `/`, `/product-list`, `/basket`, `/order-history`, `/about` oraz `404`.