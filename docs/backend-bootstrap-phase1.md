# Backend bootstrap (faza 1, tačka 1)

## Sta je uradjeno

- Kreiran je pocetni backend projekat u `backend/` sa zavisnostima: `express`, `mysql2`, `axios`, `dotenv`, `cors`.
- Dodata ulazna tacka `backend/app.js` koja podize server preko `backend/src/server.js`.
- Uveden centralni config sloj u `backend/src/config.js`; svi `process.env` pristupi su izolovani u tom fajlu.
- Dodata MySQL pool konfiguracija u `backend/src/db/pool.js`.
- Dodata start-up migraciona infrastruktura u `backend/src/db/migrations.js`:
  - `schema_version` tabela,
  - citanje trenutne verzije,
  - izvrsavanje pending migracija u transakciji.
- Dodat primer env fajla `backend/.env.example`.

## Trenutno ponasanje

- Pri pokretanju (`node app.js`) backend prvo poziva `runMigrations(dbPool)`, pa zatim podize Express aplikaciju.
- Dostupan je health endpoint: `GET /api/health` vraca `{ "status": "ok" }`.
- `LATEST_DB_VERSION` je trenutno `0`; naredne migracije se dodaju append pristupom kroz nove stavke u `migrations` nizu.
- DB konfiguracija (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) se sada cita iskljucivo iz env-a; nema hardcoded fallback vrednosti za bazu.

## Zahvaceni fajlovi

- `backend/package.json`
- `backend/app.js`
- `backend/.env.example`
- `backend/src/server.js`
- `backend/src/config.js`
- `backend/src/db/pool.js`
- `backend/src/db/migrations.js`
