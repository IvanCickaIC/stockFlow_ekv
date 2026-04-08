---
name: stockFlow backend i frontend
overview: Greenfield backend u stockFlow po postojećim pravilima (Controller → Service → Repository, SQL u `db/queries/`, jedan `migrations.js`), sa Web-ID uvozom JSON-a u MySQL i API-jem za Postman; faza 2 — Quasar frontend uz iste ograničenja (axios, bez novih deps bez odobrenja).
todos:
  - id: bootstrap-backend
    content: "Kreirati backend skeleton: package.json, app.js, config, db pool, pokretanje migracija na startu"
    status: pending
  - id: migrations-products
    content: "Append migrations.js v1: import_batches + products (+ indeksi, FK, unique za upsert ako ima source_web_id)"
    status: pending
  - id: queries-repos
    content: db/queries/products.queries.js + batches + product.repository.js (bez SQL u servisu)
    status: pending
  - id: parser-service
    content: Parser/mapper (magacin logika), webIdImportService (axios + transakcija), productService (list, markSold)
    status: pending
  - id: http-layer
    content: Controllers, routes, validators za import/list/mark-sold (+ opciono import raw body)
    status: pending
  - id: docs-postman
    content: docs/backend-phase1.md sa env, endpointima i primerima za Postman
    status: pending
  - id: phase2-frontend
    content: "Nakon stabilnog API-ja: Quasar frontend, lista, uvoz, mark-sold (bez novih deps bez odobrenja)"
    status: pending
isProject: false
---

# Plan: stockFlow — zalihe, Web-ID uvoz, prodaja (flag)

## Kontekst

- **[stockFlow](file:///home/ivanekv/Desktop/stockFlow)** trenutno ima samo [`.cursor/rules/`](file:///home/ivanekv/Desktop/stockFlow/.cursor/rules) — nema implementacije; sve treba dodati uz poštovanje [project-execution-contract](file:///home/ivanekv/Desktop/stockFlow/.cursor/rules/project-execution-contract.mdc).
- **[magacin](file:///home/ivanekv/Desktop/magacin)** (referenca, ne kopirati strukturu): [webPonudaService.js](file:///home/ivanekv/Desktop/magacin/backend/src/services/webPonudaService.js) vuče JSON (`axios.get`, `responseType: 'text'`), [parsePayload](file:///home/ivanekv/Desktop/magacin/backend/src/services/webPonudaService.js) podržava niz / string / `items` / `data`, [ponuda.js](file:///home/ivanekv/Desktop/magacin/backend/src/db/models/ponuda.js) normalizuje polja i grupe preko `glavnaSifra`. SQL je trenutno u servisu — u stockFlow to **ne** raditi; SQL ide u repozitorijume + [backend-database-sql](file:///home/ivanekv/Desktop/stockFlow/.cursor/rules/backend-database-sql.mdc).

## Faza 1 — Backend (prioritet)

### Arhitektura i paketi

- Stack usklađen sa magacin referencom: **Node.js, Express, mysql2 (pool), axios, dotenv, cors** — bez novih npm biblioteka (npr. ORM) bez eksplicitnog odobrenja.
- Kod isključivo ispod **`backend/src/`** (ulazna tačka npr. `backend/app.js` koja montira `backend/src/...`).
- Slojevi: **controller** (HTTP + validacija ulaza) → **service** (poslovna logika, poziv spoljašnjeg Web-ID) → **repository** (samo DB) → upiti iz **`backend/src/db/queries/<entitet>.queries.js`**.

```mermaid
flowchart LR
  Postman --> Controller
  Controller --> Service
  Service --> AxiosWebId[axios Web-ID]
  Service --> Repository
  Repository --> MySQL[(MySQL)]
```

### Konfiguracija

- [backend/src/config.js](file:///home/ivanekv/Desktop/stockFlow/backend/src/config.js) (kada se doda): `PORT`, MySQL (`DB_HOST`, `PORT`, `USER`, `PASSWORD`, `NAME`), Web-ID baza URL i timeout (isti obrazac kao [magacin config.js](file:///home/ivanekv/Desktop/magacin/backend/src/config.js) — `buildUrl(webId)`). **Bez `process.env` van config sloja** ([backend-architecture](file:///home/ivanekv/Desktop/stockFlow/.cursor/rules/backend-architecture.mdc)).

### Šema baze (migracije)

- Jedan fajl [backend/src/db/migrations.js](file:///home/ivanekv/Desktop/stockFlow/backend/src/db/migrations.js) sa `LATEST_DB_VERSION` i **samo append** novih verzija.
- Predlog tablica (imena mogu ostati na srpskom ili engleskom — bitno je konzistentno u kodu):
  - **`import_batches`** (ekvivalent audit trail-u kao `web_ponude`): `id`, `requested_web_id`, `source_url`, `total_items`, `main_items`, `created_at`.
  - **`products`** (stavke nakon parsiranja): kolone za pretragu kao u magacin modelu (`requested_web_id`, `parent_product_id` za hijerarhiju, `source_web_id`, `glavna_sifra`, `tip`, `profil`, `boja`, `sirina`, `visina`, `sifra`, `komada`, `kolicina`, `cena`, `cena_jm`), **`raw_json` (LONGTEXT)** za reprodukciju izvora, **`is_sold` (BOOLEAN/TINYINT)**, opciono **`sold_at`**, `import_batch_id` FK, indeksi za `is_sold`, `sifra`, `tip`, `requested_web_id`.
- **Praćenje „koliko na stanju / koliko prodato“ u fazi 1:** koristiti numerička polja iz API-ja (`komada`, `kolicina`) kao izvorne vrednosti u redu; **`is_sold`** = „prodat / ne prikazuj u listi“. Kasnije se može proširiti tabelom **kretanja zaliha** ili eksplicitnim `quantity_on_hand` / `quantity_sold` ako zatreba preciznija evidencija van onoga što Web-ID vraća.

### Parsiranje i mapiranje

- Izdvojiti **čistu funkciju** (npr. `backend/src/domain/productMapper.js` ili `services/webIdPayloadParser.js`): `parsePayload` + normalizacija + `splitPonudaGroups` — logika kao u [ponuda.js](file:///home/ivanekv/Desktop/magacin/backend/src/db/models/ponuda.js), bez SQL-a.
- **Upsert strategija:** ako API za svaku stavku ima stabilan **`webId` (`source_web_id`)**, definisati **UNIQUE** `(requested_web_id, source_web_id)` i `INSERT ... ON DUPLICATE KEY UPDATE` da ponovni uvoz za isti artikal ažurira polja umesto beskonačnog dupliranja. Ako `source_web_id` nedostaje, u planu dokumentovati fallback (npr. uvek novi red ili kompozitni ključ) nakon jednog realnog JSON uzorka.

### API za Postman (faza 1)

| Metoda | Svrha |
|--------|--------|
| `POST /api/.../import/:webId` | Pozove Web-ID, parsira, upiše batch + proizvode u transakciji |
| `GET /api/products` | Lista sa `includeSold` query (default `false`), opciono `q` / filteri po kolonama |
| `PATCH /api/products/:id` ili `POST .../mark-sold` | Postavlja `is_sold` (i `sold_at`) — „brisanje“ koje si opisao |
| (Opciono) `POST /api/.../import-preview` sa body JSON | Test bez spoljašnjeg poziva — korisno za Postman dok se URL ne stabilizuje |

- Na granici API-ja: **validacija** (`webId`, `id`, query parametri) pre servisa ([backend-architecture](file:///home/ivanekv/Desktop/stockFlow/.cursor/rules/backend-architecture.mdc)).
- Greške: jasni HTTP statusi (400 validacija, 404, 502/500 za Web-ID mrežu).

### Dokumentacija

- Nakon implementacije: kratak **`docs/backend-phase1.md`** — endpointi, env promenljive, pretpostavke o JSON-u i upsert ključu (obavezno po execution contract-u za substancijalne izmene).

---

## Faza 2 — Frontend (kasnije)

- Quasar ispod **`frontend/`** prema [frontend-quasar.mdc](file:///home/ivanekv/Desktop/stockFlow/.cursor/rules/frontend-quasar.mdc): axios centralno, API modul/kompozable, **Pinia samo ako bude eksplicitno odobreno** u `package.json`.
- Ekrani: lista artikala (bez `is_sold`), pretraga, akcija „označi kao prodat“, dugme „uvuci sa Web-ID“ koje zove isti backend endpoint kao Postman.
- CORS već na backendu kao u magacin [app.js](file:///home/ivanekv/Desktop/magacin/backend/app.js).

---

## Rizici / provera sa tobom pre koda

- **JSON format:** plan pretpostavlja isti oblik kao u magacin; ako Web-ID vrati drugačije polje, menja se samo parser/mapper, ne arhitektura.
- **Jedinstveni ključ za upsert:** potvrditi da li svaka stavka uvek ima `webId` u JSON-u; od toga zavisi da li će ponovni import biti idempotentan.
