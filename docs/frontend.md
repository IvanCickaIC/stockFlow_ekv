# Frontend Dokumentacija

Ovaj dokument opisuje trenutni frontend prikaz u `frontend/src/pages/IndexPage.vue`.

## Stack

- Quasar + Vue 3
- glavna stranica je tabela proizvoda

## Glavni prikaz

Frontend ima dve admin kontrolisane forme prikaza:
- `Stanje proizvoda`
- `Prodati proizvodi`

Header prikazuje:
- centralni naslov strane
- desno polje za pretragu (u stock modu)

## Tabela stanja

Osnovno ponasanje:
- podaci se ucitavaju sa `GET /api/products?limit=1000`
- prikazuju se glavni proizvodi (`parent_product_id === null`) koji imaju stanje (`komada > 0`)
- postoji lokalni filter po tekstu (`q-table` filter)
- stil tabele je prilagodjen radi bolje citljivosti

### Expand child redova

U admin modu glavni red se moze kliknuti i otvoriti child stavke:
- prikazuje se jedan expanded red u istom trenutku
- ponovni klik zatvara red
- child prikaz pokazuje `sifra`, opcioni `tip`, i `komada`
- ako nema child elemenata, prikazuje `Nema podelemenata`

## Admin akcije u tabeli stanja

Dostupno samo kada je admin ulogovan:
- `Prodaj 1`
- `Spoji sa glavnim iznad` (kada je red validan za spajanje)
- unos i cuvanje cene (`Sacuvaj`)
- upload nove slike (`q-file`)

## Prikaz slike

- thumbnail se prikazuje iz `/uploads/product-images/<filename>`
- klik na thumbnail otvara full-screen preview dijalog
- gost i admin mogu da kliknu na sliku za veci pregled

## Tabela prodatih proizvoda

Admin prikaz prodaje:
- ucitavanje sa `GET /api/products/sales?limit=1000`
- akcija `Vrati na stanje` zove `POST /api/products/sales/:saleId/return`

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
