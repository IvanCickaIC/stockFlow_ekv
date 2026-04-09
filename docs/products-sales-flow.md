## Import, admin prodaja i vracanje na stanje

Dodate su minimalne izmene da frontend ne bude samo read-only prikaz.

### Sta je dodato

- Import preko web-id iz frontend-a:
  - unos web-id vrednosti
  - poziv `POST /api/web-id/import/:webId`
- Prodaja proizvoda (samo admin):
  - novi endpoint `POST /api/products/:productId/sell`
  - podrazumevano se prodaje `quantity = 1` (u telu zahteva)
  - prodaja umanjuje `products.komada` i ne brise proizvod
- Istorija prodaje (samo admin):
  - nova tabela `product_sales` (migracija v3)
  - novi endpoint `GET /api/products/sales?limit=...`
  - prikazuje samo nevracene prodaje (`returned_at IS NULL`)
- Vracanje na stanje:
  - novi endpoint `POST /api/products/sales/:saleId/return`
  - povecava stanje proizvoda za prodatu kolicinu i oznacava prodaju kao vracenu
- Filtriranje stanja:
  - `GET /api/products` vraca samo proizvode sa `komada > 0`

### Izmenjeni fajlovi

- Backend:
  - `backend/src/db/migrations.js`
  - `backend/src/db/queries/product-sales.queries.js`
  - `backend/src/db/queries/products.queries.js`
  - `backend/src/middleware/admin-auth.middleware.js`
  - `backend/src/repositories/products.repository.js`
  - `backend/src/services/products.service.js`
  - `backend/src/controllers/products.controller.js`
  - `backend/src/routes/products.routes.js`
  - `backend/src/validators/products.validator.js`
  - `backend/src/config.js`
- Frontend:
  - `frontend/src/pages/IndexPage.vue`

### Ponasanje i pretpostavke

- Ako proizvod ne postoji, prodaja vraca `404`.
- Ako nema dovoljno komada, prodaja vraca `400`.
- `quantity` mora biti pozitivan ceo broj.
- Endpointi za prodaju/listu prodatih/vracanje zahtevaju header `x-admin-password`.
- Trenutna podrazumevana admin sifra je `admin123` (moze da se menja preko `ADMIN_PASSWORD` env).
