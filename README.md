
## 1. Środowisko
* Node.js: `v24.19.0`
* npm: `11.6.1`
* Next.js: `16.3.8`
* React / React DOM: `19.2.8`
* TypeScript: `5.9.3`
* ESLint: `9.39.5`
* tsx: `4.23.15`
* Tailwind CSS: `4.3.5`
* @tailwindcss/postcss: `4.3.5`
* PostCSS: `8.5.33`
* Docker / Docker Compose: `29.8.2` / `v5.6.0`
* Baza danych: obraz `postgres:17` (`PostgreSQL 17.12`)
* Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-pg`): `7.10.1`
* pg / @types/pg: `8.23.1`
* dotenv: `18.0.10`

## 2. Uruchomienie i weryfikacja
```bash
npm ci
npm run generate-data
npm run lint
npm run test
npm run build
npm run start
