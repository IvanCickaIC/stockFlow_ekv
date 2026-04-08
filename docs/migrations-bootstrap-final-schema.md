## Jedna objedinjena migracija

`backend/src/db/migrations.js` je resetovan da koristi samo jednu migraciju (`version: 1`) sa finalnom semom tabela.

### Sta je promenjeno

- Uklonjene su istorijske migracije `2..7`.
- `LATEST_DB_VERSION` je vracen na `1`.
- Ostala je jedna migracija sa finalnom semom:
  - `import_batches`: `id`, `total_items`, `main_items`
  - `products`: `id`, `import_batch_id`, `parent_product_id`, `sifra`, `sirina`, `visina`, `komada` + FK i indeksi
- `runMigrations` koristi standardan tok: pokrece migracije sa `version > currentVersion`.

### Operativna napomena

- Ako u bazi postavis `schema_version.version = 1`, migracije se vise nece izvrsavati.
- Na praznoj bazi (`version = 0`) pokrenuce se samo ta jedna pocetna migracija.
