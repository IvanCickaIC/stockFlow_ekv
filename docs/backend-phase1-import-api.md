# Backend faza 1 - minimalni import i upis

## Sta je uradjeno

- Dodat je minimalan tok `Controller -> Service -> Repository -> SQL` za Web-ID import.
- Endpoint `POST /api/web-id/import/:webId`:
  - poziva spoljasnji Web-ID URL (`WEB_ID_BASE_URL + /:webId`),
  - parsira payload (niz / string / `items` / `data`),
  - upisuje `import_batches` + `products` u jednoj DB transakciji.
- Dodati endpointi:
  - `GET /api/products?limit=100`
- Dodata je validacija ulaza za `webId` i `limit`.

## Parsiranje payload-a

- Realni uzorak URL-a `.../web-ponude-predracun/26-11-9` vraca JSON niz objekata.
- Mapiraju se samo minimalna polja u `products`:
  - `sifra`, `sirina`, `visina`, `komada`
- `parent_product_id` ostaje zbog vezivanja pomocnih stavki na poslednju glavnu stavku.

## Migracije / schema

- Dodata je append migracija (`version: 4`) koja uklanja suvisne kolone iz `products` i `import_batches`.
- Dodata je append migracija (`version: 5`) koja uklanja i `kolicina` iz `products`.
- Dodata je append migracija (`version: 6`) koja uklanja `source_url` iz `import_batches`.
- `LATEST_DB_VERSION` podignut je na `6`.

## Zahvaceni fajlovi

- `backend/src/server.js`
- `backend/src/db/migrations.js`
- `backend/src/db/queries/import-batch.queries.js`
- `backend/src/db/queries/products.queries.js`
- `backend/src/repositories/import-batch.repository.js`
- `backend/src/repositories/products.repository.js`
- `backend/src/services/web-id-payload.parser.js`
- `backend/src/services/web-id-import.service.js`
- `backend/src/services/products.service.js`
- `backend/src/controllers/import.controller.js`
- `backend/src/controllers/products.controller.js`
- `backend/src/routes/import.routes.js`
- `backend/src/routes/products.routes.js`
- `backend/src/validators/import.validator.js`
- `backend/src/validators/products.validator.js`
- `backend/.env.example`
