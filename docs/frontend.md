# Frontend Dokumentacija

Ovaj dokument opisuje trenutni frontend prikaz u dve stranice:
- javna strana: `frontend/src/pages/IndexPage.vue`
- admin strana: `frontend/src/pages/AdminPage.vue` na ruti `/admin`

## Stack

- Quasar + Vue 3
- glavna stranica je tabela proizvoda

## Glavni prikaz

Javna strana prikazuje samo stanje proizvoda, bez admin login forme.

Admin strana na `/admin` prikazuje:
- login
- stanje proizvoda
- prodatu istoriju
- import po Web-ID
- cenu i sliku

Header prikazuje:
- centralni naslov strane
- desno polje za pretragu (u stock modu)

## Tabela stanja

Osnovno ponasanje:
- podaci se ucitavaju sa `GET /api/products?limit=1000`
- prikazuju se glavni proizvodi (`parent_product_id === null`) koji imaju stanje (`komada > 0`)
- za glavne proizvode koji dele isti `web_id_order` i isti `import_batch_id`, kolone `Sifra` i `Tip` prikazuju spojene vrednosti (`v1 + v2 + ...`)
- prikazuje se jedan red po kombinaciji `import_batch_id + web_id_order` (nema spajanja izmedju razlicitih batch-eva)
- postoji lokalni filter po tekstu (`q-table` filter)
- stil tabele je prilagodjen radi bolje citljivosti
- admin tabele imaju ukljuceno prelamanje sadrzaja u celijama (`wrap-cells`) tako da se redovi sire u visinu umesto da tabela bezi u sirinu

### Expand child redova

Na admin strani glavni red se moze kliknuti i otvoriti child stavke:
- prikazuje se jedan expanded red u istom trenutku
- ponovni klik zatvara red
- child prikaz pokazuje `sifra`, opcioni `tip`, i `komada`
- ako nema child elemenata, prikazuje `Nema podelemenata`

## Admin akcije u tabeli stanja

Dostupno samo na `/admin` i kada je admin ulogovan:
- `Prodaj 1`
- unos i cuvanje cene (`Sacuvaj`)
- upload nove slike (`q-file`)
- brisanje pojedinacne slike (`Obrisi` pored svake slike u listi)
- brisanje svih slika za taj glavni proizvod (`Obrisi slike`) iz baze i foldera

Spajanje glavne numericke sifre je automatsko tokom importa:
- nema rucnog dugmeta za spajanje
- ciljni roditelj je glavni element sa istim `#` (`web_id_order`)

## Prikaz slike

- thumbnail se prikazuje iz `/uploads/product-images/<filename>`
- klik na thumbnail otvara full-screen preview dijalog
- gost i admin mogu da kliknu na sliku za veci pregled

## Tabela prodatih proizvoda

Admin prikaz prodaje:
- ucitavanje sa `GET /api/products/sales?limit=1000`
- grupno prodate stavke se vide kao jedan red sa spojenim siframa (`+`)
- akcija `Vrati na stanje` zove `POST /api/products/sales/:saleId/return`
- vracanje radi nad celom grupom kada je prodaja grupna

## Vidljivost kolona za gosta

Kada admin nije ulogovan, sakrivene su kolone:
- `web_id`
- `web_id_order`
- `tip`
- `sirina`
- `visina`
- admin akcije

## Dev proxy

U `frontend/quasar.config.js` postoje proxy pravila:
- `/api` -> backend
- `/uploads` -> backend

To omogucava da frontend u dev rezimu radi bez menjanja URL-ova u komponenti.

## Port i razdvojeni deploy

- Dev frontend port je konfigurabilan kroz `FRONTEND_PORT` (default `9000`).
- Dev proxy target je konfigurabilan kroz `BACKEND_BASE_URL` (default `http://localhost:3001`).
- `quasar.config.js` eksplicitno ucitava `.env.development` / `.env.production` u `process.env`, pa `FRONTEND_PORT` i `BACKEND_BASE_URL` rade direktno iz env fajla.
- U development modu frontend koristi relativne putanje (`/api`, `/uploads`) kao i ranije.
- U production buildu frontend koristi `VITE_BACKEND_BASE_URL` za `/api` i `/uploads`.
- Preporucene env datoteke:
  - `frontend/.env.development`
  - `frontend/.env.production`
