# Backend faza 1 - tacka 2 (migracije products)

## Sta je uradjeno

- U `backend/src/db/migrations.js` dodat je migration korak `version: 1`.
- `LATEST_DB_VERSION` podignut je sa `0` na `1`.
- Kreirana tabela `import_batches` za audit importa sa Web-ID izvora.
- Kreirana tabela `products` za skladistenje svih stavki (main i pomocnih).

## Model podataka (minimalna varijanta po zahtevu)

- Veza sa web importom:
  - `requested_web_id` (web-id koji je trazen)
  - `source_web_id` (stavkin `webId` iz JSON-a, kad postoji)
  - `import_batch_id` (FK ka `import_batches.id`)
- Main/pomocne stavke:
  - `is_main_item` (`glavnaSifra` logika)
  - `parent_product_id` (pomocna stavka pripada main stavci)
- Kljucna stock polja:
  - `proizvod`, `sifra`, `sirina`, `visina`, `kolicina`
- Operativno:
  - `is_sold` za stanje na lageru
  - `created_at` za osnovno pracenje unosa

## Odluke i pretpostavke

- Tabela je namerno svedena na minimalna poslovno bitna polja.
- `requested_web_id` + `source_web_id` ostaje UNIQUE radi kontrolisanog importa.
- Parsiranje i mapiranje payload-a ostaju za naredni planirani korak.

## Zahvaceni fajlovi

- `backend/src/db/migrations.js`
