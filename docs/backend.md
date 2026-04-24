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
- `SUPERADMIN_PASSWORD` (podrazumevano: `admin321`)
- `WEB_ID_BASE_URL` (podrazumevano: `http://localhost:8080`)
- `WEB_ID_TIMEOUT_MS` (podrazumevano: `10000`)
- `PRODUCT_IMAGE_MAX_BYTES` (podrazumevano: `5242880` = 5 MB)
- `IMAGE_DB_BASE_PATH` (podrazumevano: `/mnt/Slike/lager`)

## Migracije i baza

Migracije su u `backend/src/db/migrations.js` sa rastucim `version`.

- `LATEST_DB_VERSION = 2`
- **Puna sema u jednom koraku** (`version: 1`): `import_batches`, `products` (bez kolone za sliku), `product_images`, `product_sales`
- `version: 2` menja kolonu `product_images.rel_path` u `product_images.path`
- Za potpuno cist pocetak: obrisi sve tabele u bazi (ukljucujuci `schema_version`) ili napravi praznu bazu, pa pokreni backend da se migracija izvrsi od nule

### Brisanja (CASCADE)

- `DELETE` na `import_batches` brise sve proizvode tog batch-a (`products.import_batch_id` → `ON DELETE CASCADE`), sto kaskadno brise `product_images` i `product_sales` za te proizvode
- `DELETE` na `products` brise sve redove u `product_images` i `product_sales` za taj proizvod (`ON DELETE CASCADE`); deca sa `parent_product_id` koji pokazuju na obrisanog roditelja dobijaju `NULL` na tom polju (`ON DELETE SET NULL`)
- Fajlovi slika na disku se **ne** brisu automatski iz MySQL-a; aplikacija to radi u admin endpointima ispod

### Tabele

1. `import_batches`
- `id`
- `web_id`
- `total_items`
- `main_items`

2. `products`
- `id`
- `import_batch_id` (FK → `import_batches`, `ON DELETE CASCADE`)
- `parent_product_id` (FK → `products`, `ON DELETE SET NULL`)
- `web_id_order`
- `sifra`
- `tip`
- `cena`
- `sirina`
- `visina`
- `komada`
- (nema kolone za putanju slike; slike su samo u `product_images`)

3. `product_images`
- `id`
- `product_id` (FK na `products`, `ON DELETE CASCADE`)
- `path` (apsolutna putanja koja se cuva u bazi, npr. `/mnt/Slike/lager/product-1-abc.png`)

4. `product_sales`
- `id`
- `product_id` (FK na `products`, `ON DELETE CASCADE`)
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

Kada je `totalItems` jednako `0`, odgovor dodaje polje `warning` (npr. prazan niz stavki iz `WEB_ID_BASE_URL`); batch se ipak upisuje u `import_batches`.

Brisanje import batch-a (admin, isti `x-admin-password` header):

- `DELETE /api/web-id/batches/:batchId`
- pre brisanja reda u `import_batches` prikupljaju se svi `path` zapisi iz `product_images`; nakon `DELETE` (CASCADE u bazi) obrisu se i odgovarajuci fajlovi iz direktorijuma definisanog sa `IMAGE_DB_BASE_PATH`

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
- ukljucuje i polja za frontend prikaz (`tip`, `web_id_order`, `cena`, `slika_rel_paths`, itd.); `slika_rel_path` u JSON-u je **izracunato** kao prva slika iz galerije (nije kolona u bazi)

### Admin endpointi

Svi admin endpointi traze header:
- `x-admin-password: <admin-password>`
- Ako je lozinka `ADMIN_PASSWORD`, korisnik je `admin`
- Ako je lozinka `SUPERADMIN_PASSWORD`, korisnik je `superadmin` (ima sve admin privilegije + dodatne superadmin akcije)

1. Prodaja stavke
- `POST /api/products/:productId/sell`
- body:

```json
{
  "quantity": 1
}
```
- ako proizvod ima `web_id_order`, prodaja ide grupno samo za stavke koje imaju isti `web_id_order` i isti `import_batch_id` (jedna akcija prodaje vise sifara zajedno samo unutar istog batch-a)

2. Istorija prodaje
- `GET /api/products/sales?limit=1000`
- vraca samo nevracene prodaje (`returned_at IS NULL`)
- grupne prodaje su spojene u jedan red sa `sifra_snapshot` formatom `sifra1 + sifra2 + ...`

Admin role info (admin)
- `GET /api/products/admin-role`
- vraca `{ "role": "admin" | "superadmin" | null }`

3. Vracanje na stanje
- `POST /api/products/sales/:saleId/return`
- za grupnu prodaju vraca celu grupu zajedno (sve redove iz iste prodaje)

4. Cuvanje cene
- `PUT /api/products/:productId/price`
- cena moze biti broj >= 0 ili `null`

5. Spajanje sa prethodnim glavnim proizvodom (legacy/admin endpoint)
- `POST /api/products/:productId/merge-with-previous-main`
- vazi samo za glavne proizvode (`parent_product_id IS NULL`) sa numerickom sifrom

6. Upload slike (dodavanje u galeriju)
- `PUT /api/products/:productId/image`
- body: raw image bytes
- dozvoljeni `Content-Type`: `image/jpeg`, `image/png`, `image/webp`, `image/gif`
- dozvoljen i `application/octet-stream` ako magic bytes odgovaraju slici
- samo glavni proizvod moze imati slike
- svaki uspesan upload dodaje novi fajl (`product-<id>-<random>.<ext>`); stari fajlovi ostaju na disku dok ih ne obrises eksplicitno
- odgovor ukljucuje `slika_rel_paths` (ceo niz) i `slika_rel_path` (prva slika, izracunato za API)

7. Brisanje slika proizvoda (admin)
- `DELETE /api/products/:productId/images`
- brise sve slike tog proizvoda iz `product_images` i pokusava da obrise odgovarajuce fajlove iz `IMAGE_DB_BASE_PATH`
- endpoint vazi samo za glavni proizvod (`parent_product_id IS NULL`)

7.1 Brisanje jedne slike proizvoda (admin)
- `DELETE /api/products/:productId/image?imagePath=<apsolutna-putanja-iz-baze>`
- brise samo jednu sliku koja pripada tom proizvodu i pokusava da obrise odgovarajuci fajl iz `IMAGE_DB_BASE_PATH`
- endpoint vazi samo za glavni proizvod (`parent_product_id IS NULL`)

8. Brisanje proizvoda (admin)
- `DELETE /api/products/:productId`
- pre `DELETE` iz baze citaju se putanje iz `product_images`; nakon brisanja proizvoda (CASCADE brise redove u `product_images` i `product_sales`) obrisu se fajlovi slika sa diska

9. Brisanje prodatog proizvoda (superadmin)
- `DELETE /api/products/sales/:saleId`
- zahteva `x-admin-password` sa `SUPERADMIN_PASSWORD` (obicni admin dobija `403`)
- nalazi prodaju po `saleId`; ako je deo grupne prodaje (`sale_group_key`), brise celu grupu
- brise proizvode iz te prodaje (`products`), pa kaskadno i `product_sales` / `product_images` iz baze
- pre brisanja kupi putanje slika i posle transakcije pokusa da obrise fajlove iz `IMAGE_DB_BASE_PATH`
- ako nakon brisanja proizvoda batch ostane bez ijednog proizvoda, automatski brise i taj `import_batches` red

## Slike proizvoda

- fizicki fajlovi se cuvaju u direktorijumu iz `IMAGE_DB_BASE_PATH` (npr. `/mnt/Slike/lager`)
- u bazi (`product_images.path`) se cuva apsolutna putanja za klijenta iz `IMAGE_DB_BASE_PATH` (npr. `/mnt/Slike/lager/<filename>`)
- javni URL: `/uploads/product-images/<filename>`
- galerija iskljucivo u tabeli `product_images`
- `GET /api/products` vraca `slika_rel_paths` (niz, redosled po `product_images.id`) i `slika_rel_path` kao prvu stavku niza (nema odvojene kolone u `products`)
- agregacija u SQL-u: `GROUP_CONCAT` sa separatorom string literalom `'|||__IMGSEP__|||'` (kompatibilno sa MariaDB)
- backend expose-uje upload folder kroz static rutu u `backend/src/server.js`

## LAN napomena (dev)

Za test sa drugih uredjaja u mrezi:
- frontend dev server: `0.0.0.0`
- backend listener: `0.0.0.0`
- otvori frontend na `http://<lan-ip>:9000`
- backend po potrebi na `http://<lan-ip>:3001`

Ako ne radi, proveriti firewall i router isolation.
