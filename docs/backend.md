# Backend Dokumentacija

Ovaj dokument je glavni backend izvor istine.

## Kratak pregled

Backend je Express API sa MySQL bazom i podrzava:
- import proizvoda po Web-ID
- prikaz proizvoda na stanju
- admin prodaju i vracanje prodatih stavki
- admin upload slike proizvoda
- admin update cene
- automatsko spajanje glavne numericke sifre sa glavnim proizvodom istog `#` (`web_id_order`) tokom importa

## Pokretanje i env

Backend cita varijable iz `backend/.env`.

Obavezno:
- `PORT`
- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

Opciono:
- `ADMIN_PASSWORD` (podrazumevano: `admin123`)
- `WEB_ID_BASE_URL` (podrazumevano: `http://localhost:8080`)
- `WEB_ID_TIMEOUT_MS` (podrazumevano: `10000`)
- `PRODUCT_IMAGE_MAX_BYTES` (podrazumevano: `5242880` = 5 MB)

## Migracije i baza

Migracije su objedinjene u jednu pocetnu migraciju.

- fajl: `backend/src/db/migrations.js`
- `LATEST_DB_VERSION = 1`
- na praznoj bazi pokrece se samo migracija `version: 1`
- ova migracija odmah pravi finalnu semu

### Tabele

1. `import_batches`
- `id`
- `web_id`
- `total_items`
- `main_items`

2. `products`
- `id`
- `import_batch_id`
- `parent_product_id`
- `web_id_order`
- `sifra`
- `tip`
- `cena`
- `sirina`
- `visina`
- `komada`
- `slika_rel_path`

3. `product_sales`
- `id`
- `product_id`
- `sifra_snapshot`
- `quantity`
- `sold_at`
- `returned_at`

## API pregled

Base primer: `http://localhost:3001`

### Health

- `GET /api/health`
- response: `{ "status": "ok" }`

### Import po Web-ID

- `POST /api/web-id/import/:webId`
- primer: `POST /api/web-id/import/12345`
- uspesno: `201`
- telo:

```json
{
  "importBatchId": 15,
  "totalItems": 86,
  "mainItems": 20
}
```

#### Zastita od duplog importa

Ako isti Web-ID vec postoji u `import_batches.web_id`, vraca se `409`.

Primer poruke:
- `Nije moguce ponovo ubaciti Web-ID <value>, vec postoji u bazi.`

#### Auto-spajanje glavne numericke sifre

Tokom importa:
- stavka koja je oznacena kao glavni proizvod i ima numericku `sifra` vrednost automatski postaje child kada postoji glavni proizvod sa istim `#` (`web_id_order`)
- fallback je numericka vrednost `sifra` kada `web_id_order` nije pouzdan
- nema potrebe za rucnim klikom za spajanje na frontendu

### Lista proizvoda

- `GET /api/products?limit=1000`
- vraca samo stavke koje su na stanju (`komada > 0`)
- ukljucuje i polja za frontend prikaz (`tip`, `web_id_order`, `cena`, `slika_rel_path`, itd.)

### Admin endpointi

Svi admin endpointi traze header:
- `x-admin-password: <admin-password>`

1. Prodaja stavke
- `POST /api/products/:productId/sell`
- body:

```json
{
  "quantity": 1
}
```

2. Istorija prodaje
- `GET /api/products/sales?limit=1000`
- vraca samo nevracene prodaje (`returned_at IS NULL`)

3. Vracanje na stanje
- `POST /api/products/sales/:saleId/return`

4. Cuvanje cene
- `PUT /api/products/:productId/price`
- cena moze biti broj >= 0 ili `null`

5. Spajanje sa prethodnim glavnim proizvodom (legacy/admin endpoint)
- `POST /api/products/:productId/merge-with-previous-main`
- vazi samo za glavne proizvode (`parent_product_id IS NULL`) sa numerickom sifrom

6. Upload slike
- `PUT /api/products/:productId/image`
- body: raw image bytes
- dozvoljeni `Content-Type`: `image/jpeg`, `image/png`, `image/webp`, `image/gif`
- dozvoljen i `application/octet-stream` ako magic bytes odgovaraju slici
- samo glavni proizvod moze imati sliku

## Slike proizvoda

- slike se cuvaju u: `backend/storage/product-images/`
- javni URL: `/uploads/product-images/<filename>`
- u bazi se cuva samo naziv fajla (`products.slika_rel_path`)
- backend expose-uje upload folder kroz static rutu u `backend/src/server.js`

## LAN napomena (dev)

Za test sa drugih uredjaja u mrezi:
- frontend dev server: `0.0.0.0`
- backend listener: `0.0.0.0`
- otvori frontend na `http://<lan-ip>:9000`
- backend po potrebi na `http://<lan-ip>:3001`

Ako ne radi, proveriti firewall i router isolation.
