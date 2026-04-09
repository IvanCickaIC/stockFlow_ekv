# Web-ID order kolona i jednokratni backfill

Uvedena je kolona `web_id_order` na nivou proizvoda (`products`) da bi svaka glavna sifra imala svoj redni broj izveden iz `webID` vrednosti iz payload-a.

## Sta je promenjeno

- `backend/src/db/migrations.js`
  - Migracija `version: 6` je prethodno dodala `import_batches.web_id_order`.
  - Nova migracija `version: 7` dodaje `products.web_id_order` (`INT UNSIGNED NULL`) + indeks.
  - `version: 7` radi jednokratni backfill za postojecu bazu:
    - glavnim proizvodima (`parent_product_id IS NULL`) upisuje vrednost iz `import_batches.web_id_order`.
  - Nova migracija `version: 8` dodaje `products.cena` (`DECIMAL(12,2) NULL`) i uklanja `import_batches.web_id_order`.
- `backend/src/db/queries/import-batch.queries.js`
  - `INSERT_IMPORT_BATCH` vise ne upisuje `web_id_order`.
- `backend/src/db/queries/products.queries.js`
  - `INSERT_PRODUCT` sada upisuje `web_id_order`.
  - `SELECT_PRODUCTS` sada cita `p.web_id_order`.
  - Dodat `UPDATE_PRODUCT_PRICE` za rucni upis cene.
- `backend/src/repositories/import-batch.repository.js`
  - `createImportBatch` vise ne prima `webIdOrder`.
- `backend/src/repositories/products.repository.js`
  - `createProduct` prosledjuje `webIdOrder` u INSERT.
- `backend/src/services/web-id-import.service.js`
  - `web_id_order` se upisuje na nivou proizvoda pri importu.
  - Upisuje se za glavne stavke (`isMainItem`), izvedeno iz payload `webID`.
- `backend/src/routes/products.routes.js`, `backend/src/controllers/products.controller.js`, `backend/src/services/products.service.js`, `backend/src/repositories/products.repository.js`, `backend/src/validators/products.validator.js`
  - Dodat admin endpoint `PUT /api/products/:productId/price` za rucni upis cene (`cena`) i cuvanje u bazi.
- `frontend/src/pages/IndexPage.vue`
  - Dodata kolona `Cena`.
  - Za admina je omogucen rucni unos i cuvanje cene po proizvodu.
  - Ako cena nije postavljena, prikazuje se tekst `nije napravljena`.
- `backend/src/services/web-id-payload.parser.js`
  - Mapiranje proizvoda sada izvodi `webIdOrder` iz `webID`/`webId`/`web_id` polja svake stavke (`broj pre # + 1`).

## Napomena o jednokratnosti

Backfill za `products.web_id_order` se izvrsava samo jednom kroz migraciju verzije 7. Novi importi posle toga upisuju vrednost direktno u `products`. Kolona `import_batches.web_id_order` je uklonjena migracijom verzije 8.
