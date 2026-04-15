# stockFlow API integracija

Ovaj dokument je napisan kao ugovor za drugi program ili AI agenta koji treba da koristi stockFlow backend.
Fokus je na tome kako da se API cita, kako da se upisuje, sta se cuva u bazi i sta se vraca iz svake rute.

## Kako da se koristi

1. Prvo procitaj ovaj dokument i `backend.md`.
2. Za citanje stanja koristi javne GET rute.
3. Za izmene koristi admin rute i posalji header `x-admin-password`.
4. Slike salji kao raw binarni body, ne kao `multipart/form-data`.

## Osnovni podaci

- Base URL u radu zavisi od pokrenutog backend procesa, tipicno `http://localhost:3000`.
- Backend izlaže zdravlje sistema na `GET /api/health`.
- Svi odgovori su JSON, osim upload zahteva koji prima binarne podatke.
- Admin autentikacija se radi preko header-a `x-admin-password`.
- Podrazumevana admin sifra je `admin123`, osim ako je promenjena u `backend/.env` kroz `ADMIN_PASSWORD`.

## Model baze

### `import_batches`

Cuva jedan import po Web-ID vrednosti.

- `id` - primarni kljuc.
- `web_id` - Web-ID koji je importovan.
- `total_items` - ukupan broj stavki koje je izvor vratio.
- `main_items` - broj stavki oznacenih kao glavni proizvod.

### `products`

Cuva sve proizvode iz importa i njihove veze.

- `id` - primarni kljuc.
- `import_batch_id` - veza ka `import_batches.id`.
- `parent_product_id` - veza ka roditeljskom proizvodu, ili `NULL` za glavni proizvod.
- `web_id_order` - redni broj izveden iz Web-ID prefiksa, koristi se za automatsko spajanje.
- `sifra` - sifra proizvoda.
- `tip` - tip proizvoda.
- `cena` - cena proizvoda, decimalna vrednost ili `NULL`.
- `sirina` - sirina proizvoda.
- `visina` - visina proizvoda.
- `komada` - kolicina na stanju.

Napomena: u tabeli `products` ne postoji kolona za sliku.

### `product_images`

Cuva galeriju slika za glavni proizvod.

- `id` - primarni kljuc.
- `product_id` - veza ka `products.id`.
- `path` - putanja koja se cuva u bazi, npr. `/mnt/Slike/lager/product-12-abc123.png`.

### `product_sales`

Cuva istoriju prodaje.

- `id` - primarni kljuc.
- `product_id` - veza ka `products.id`.
- `sifra_snapshot` - kopija sifre u trenutku prodaje.
- `quantity` - prodati broj komada.
- `sold_at` - vreme prodaje.
- `returned_at` - vreme vracanja na stanje, ili `NULL` ako nije vraceno.

## Spoljasnji Web-ID payload

Import endpoint cita payload sa spoljnog izvora definisanog preko `WEB_ID_BASE_URL`.

Prihvata se jedan od ova tri formata:

- niz stavki
- objekat sa poljem `items`
- objekat sa poljem `data`

Svaka stavka moze da koristi sledeca polja:

- `glavnaSifra` - ako postoji i ima truthy vrednost, stavka se tretira kao glavni proizvod.
- `webID`, `webId` ili `web_id` - Web-ID vrednost stavke.
- `sifra` - sifra proizvoda.
- `tip` - tip proizvoda.
- `sirina` - sirina.
- `visina` - visina.
- `komada` - kolicina.

Ako `webID` pocinje brojevima pa karakterom `#`, broj pre `#` se koristi za izvodenje `web_id_order`.
Primer: `12#ABC` daje `web_id_order = 13`.

## Citanje podataka

### `GET /api/health`

Provera da li backend radi.

Odgovor:

```json
{ "status": "ok" }
```

### `GET /api/products?limit=1000`

Vraća listu proizvoda sa stanjem vecim od nule.

Pravila:

- `limit` mora biti pozitivan integer od 1 do 1000.
- podrazumevana vrednost je 100 ako parametar nije poslat.
- redosled je po `id` opadajuće.
- vracaju se i glavni i child redovi koji imaju `komada > 0`.

Svaki objekat u nizu sadrzi:

- `id`
- `import_batch_id`
- `web_id`
- `web_id_order`
- `cena`
- `parent_product_id`
- `sifra`
- `tip`
- `sirina`
- `visina`
- `komada`
- `slika_rel_path`
- `slika_rel_paths`
- `can_merge_with_previous_main`

Napomena o tipovima:

- decimalna polja kao `cena`, `sirina`, `visina`, `komada` i `quantity` mogu stici kao stringovi, jer ih MySQL drajver cesto serijalizuje tako.
- na strani potrosaca ih je bezbedno normalizovati preko `Number(...)`.

Polja vezana za sliku:

- `slika_rel_paths` je niz svih slika tog proizvoda, izvucen iz `product_images.path`.
- `slika_rel_path` je prva slika iz tog niza.
- ako nema slike, oba polja su prazna ili `null` zavisno od toka podataka.

Primer odgovora:

```json
[
  {
    "id": 41,
    "import_batch_id": 9,
    "web_id": "26-11-9",
    "web_id_order": 12,
    "cena": "125.00",
    "parent_product_id": null,
    "sifra": "A-100",
    "tip": "stolica",
    "sirina": "45.0000",
    "visina": "90.0000",
    "komada": "3.0000",
    "slika_rel_path": "/mnt/Slike/lager/product-41-abc.png",
    "slika_rel_paths": [
      "/mnt/Slike/lager/product-41-abc.png"
    ],
    "can_merge_with_previous_main": 1
  }
]
```

### `GET /api/products/sales?limit=1000`

Vraca aktivnu istoriju prodaje, odnosno samo stavke gde je `returned_at IS NULL`.

Ova ruta zahteva admin header.

Svaki red sadrzi:

- `id`
- `product_id`
- `sifra_snapshot`
- `quantity`
- `sold_at`
- `web_id`

I ovde `quantity` moze biti string ako ga drajver vrati kao DECIMAL vrednost.

## Upis podataka

### `POST /api/web-id/import/:webId`

Pokrece import sa spoljnog Web-ID izvora.

Zahteva admin header.

Ponasanje:

- proverava da li Web-ID vec postoji u `import_batches.web_id`
- ako postoji, vraca `409`
- ako izvor vrati prazan niz, batch se i dalje upisuje, ali odgovor sadrzi `warning`
- tokom importa se automatski povezuju glavni proizvodi preko `web_id_order` ili numericke `sifra`

Uspesan odgovor (`201`):

```json
{
  "importBatchId": 15,
  "totalItems": 86,
  "mainItems": 20
}
```

Ako je izvor prazan, dodaje se jos i:

```json
{
  "warning": "Izvor nije vratio nijednu stavku (prazan niz). Proveri Web-ID i odgovor iz WEB_ID_BASE_URL; slike i dalje dodajes rucno u adminu."
}
```

### `POST /api/products/:productId/sell`

Prodaje kolicinu sa stanja i cuva zapis u `product_sales`.

Zahteva admin header.

Body:

```json
{
  "quantity": 1
}
```

Pravila:

- `quantity` mora biti pozitivan ceo broj.
- ako proizvod ne postoji, vraca `404`.
- ako nema dovoljno kolicine, vraca `400` i polje `currentQuantity`.

Uspesan odgovor:

```json
{
  "status": "ok",
  "productId": 41,
  "soldQuantity": 1,
  "remainingQuantity": 2
}
```

### `POST /api/products/sales/:saleId/return`

Vraca prodat proizvod na stanje.

Zahteva admin header.

Ako prodaja ne postoji ili je vec vracena, vraca `404`.

Uspesan odgovor:

```json
{
  "status": "ok",
  "saleId": 77,
  "productId": 41,
  "restoredQuantity": 1
}
```

### `PUT /api/products/:productId/price`

Menja cenu proizvoda.

Zahteva admin header.

Body:

```json
{
  "cena": 129.99
}
```

Dozvoljeno je i:

```json
{
  "cena": null
}
```

Pravila:

- `cena` mora postojati u body-ju.
- moze biti broj veci ili jednak nuli.
- moze biti `null`.
- vrednost se zaokruzuje na dve decimale.

Uspesan odgovor:

```json
{
  "status": "ok",
  "productId": 41,
  "cena": 129.99
}
```

### `PUT /api/products/:productId/image`

Dodaje novu sliku u galeriju proizvoda.

Zahteva admin header.

Body mora biti raw image bytes, ne JSON i ne multipart upload.

Prihvaceni `Content-Type`:

- `image/jpeg`
- `image/png`
- `image/webp`
- `image/gif`
- `application/octet-stream` ako magic bytes odgovaraju slici

Pravila:

- samo glavni proizvod moze da ima slike
- svaka nova slika pravi novi fajl
- stara slika ostaje na disku dok se ne obrise posebno
- limit velicine je definisan preko `PRODUCT_IMAGE_MAX_BYTES`

Uspesan odgovor:

```json
{
  "status": "ok",
  "productId": 41,
  "slika_rel_path": "/mnt/Slike/lager/product-41-abc.png",
  "slika_rel_paths": [
    "/mnt/Slike/lager/product-41-abc.png"
  ],
  "publicUrl": "/uploads/product-images/product-41-abc.png"
}
```

### `DELETE /api/products/:productId`

Brise proizvod iz baze i njegovo slike sa diska.

Zahteva admin header.

Ponasanje:

- pre brisanja se procitaju svi putanje iz `product_images`
- nakon brisanja se uklanjaju fajlovi sa storage diska
- ako proizvod ne postoji, vraca `404`

Uspesan odgovor:

```json
{
  "status": "ok",
  "productId": 41
}
```

### `DELETE /api/web-id/batches/:batchId`

Brise ceo import batch.

Zahteva admin header.

Ponasanje:

- brise batch iz `import_batches`
- zbog CASCADE brisanja nestaju povezani proizvodi, slike i prodaje
- nakon toga se obrisu fajlovi slika koji su pripadali tom batch-u

Uspesan odgovor:

```json
{
  "status": "ok",
  "batchId": 15,
  "deletedImageFiles": 4
}
```

### `POST /api/products/:productId/merge-with-previous-main`

Rucno spaja glavni proizvod sa prethodnim glavnim proizvodom iz istog importa.

Zahteva admin header.

Pravila:

- radi samo za glavne proizvode (`parent_product_id IS NULL`)
- proizvod mora imati numericku `sifra`
- mora postojati prethodni glavni proizvod u istom batch-u

Uspesan odgovor:

```json
{
  "status": "ok",
  "productId": 41,
  "parentProductId": 12
}
```

## Publicna ruta za slike

Backend izlaže staticki folder na:

- `/uploads/product-images/<filename>`

U bazi se ne cuva javni URL nego putanja u formatu iz `IMAGE_DB_BASE_PATH`.

Primer:

- fizicki fajl: `backend/storage/product-images/product-41-abc.png`
- DB vrednost: `/mnt/Slike/lager/product-41-abc.png`
- javni URL: `/uploads/product-images/product-41-abc.png`

## Standardni odgovori za greske

### 400

Koristi se za neispravne parametre, los body ili validacioni problem.

Primer:

```json
{ "message": "productId must be a positive integer" }
```

### 401

Koristi se kada admin header nije validan.

Primer:

```json
{ "message": "Admin authorization failed" }
```

### 404

Koristi se kada trazeni proizvod, prodaja ili batch ne postoji.

Primer:

```json
{ "message": "Product not found" }
```

### 409

Koristi se kada se pokusa dupli import istog Web-ID-a.

Primer:

```json
{ "message": "Nije moguce ponovo ubaciti Web-ID 12345, vec postoji u bazi." }
```

### 502

Koristi se kada fail-uje citanje spoljnog Web-ID izvora.

Primer:

```json
{
  "message": "Failed to import from Web-ID",
  "details": "..."
}
```

### 500

Koristi se za neocekivane greske u backend-u.

## Kratak rezime za integraciju

Ako drugi program samo cita podatke, dovoljno je da koristi `GET /api/products?limit=1000` i po potrebi `GET /api/products/sales?limit=1000`.

Ako drugi program upisuje podatke, mora da salje `x-admin-password` i da koristi:

- `POST /api/web-id/import/:webId`
- `POST /api/products/:productId/sell`
- `POST /api/products/sales/:saleId/return`
- `PUT /api/products/:productId/price`
- `PUT /api/products/:productId/image`
- `DELETE /api/products/:productId`
- `DELETE /api/web-id/batches/:batchId`
- `POST /api/products/:productId/merge-with-previous-main`

Za potpunu automatizaciju, najvaznije je da se ispostuje model:

- glavni proizvod je `parent_product_id = NULL`
- child stavke imaju `parent_product_id` na roditelja
- slike se cuvaju samo za glavni proizvod
- stanje se menja preko prodaje i vracanja prodaje