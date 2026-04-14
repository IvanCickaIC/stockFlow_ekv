# stockFlow

Centralizovan pregled projekta i dokumentacije.

## Sadrzaj

- `backend/` - Express + MySQL API za import i listanje proizvoda.
- `frontend/` - Quasar (Vue) aplikacija za prikaz glavnih i pomocnih stavki.
- `docs/` - tehnicka dokumentacija po temama.

## Brzi start

1. Konfigurisati backend env:
   - kopirati `backend/.env.example` u `backend/.env`
   - uneti MySQL parametre (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`)
2. Instalirati zavisnosti:
   - `npm install --prefix backend`
   - `npm install --prefix frontend`
3. Pokrenuti aplikacije:
   - backend: `npm run --prefix backend dev` (ili `npm start --prefix backend`)
   - frontend: `npm run --prefix frontend dev`
4. Otvoriti frontend URL iz terminala (tipicno `http://localhost:9000`).

## API (osnovno)

- Health: `GET /api/health`
- Import po Web-ID: `POST /api/web-id/import/:webId`
- Lista proizvoda: `GET /api/products?limit=100`

Detaljan API i ponasanje su u `docs/README.md`.

## Dokumentacija

Ulazna tacka za svu dokumentaciju: `docs/README.md`.

Za svakodnevni rad koristi pre svega:

- `docs/README.md`
- `docs/backend.md` (kompletan backend tok, API, migracije i admin funkcije)
- `docs/frontend.md` (glavni UI prikaz i ponasanje tabele)
