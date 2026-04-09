# Backend phase 1 (Postman test guide)

This document describes current backend behavior for importing products and testing through Postman.

## Environment

Backend reads env vars from `backend/.env`.

Required:
- `PORT`
- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

Optional:
- `WEB_ID_BASE_URL` (default: `http://localhost:8080`)
- `WEB_ID_TIMEOUT_MS` (default: `10000`)

## Endpoints

Base URL examples below use `http://localhost:3000`.

### Health check

- `GET /api/health`
- Response `200`:

```json
{ "status": "ok" }
```

### Import products by Web-ID

- `POST /api/web-id/import/:webId`
- Example: `POST /api/web-id/import/12345`
- Success `201`:

```json
{
  "importBatchId": 15,
  "totalItems": 86,
  "mainItems": 20
}
```

- Validation error `400`:

```json
{ "message": "webId is required" }
```

- Upstream/network error `502`:

```json
{
  "message": "Failed to import from Web-ID",
  "details": "..."
}
```

### List products

- `GET /api/products`
- Query params:
  - `limit` (default `100`, max `1000`)
- Example: `GET /api/products?limit=50`
- Success `200`: array of product rows.

### Sell product

- `POST /api/products/:productId/sell`
- Required header: `x-admin-password: <password>`
- Request body:

```json
{
  "quantity": 1
}
```

- Success `200`:

```json
{
  "status": "ok",
  "productId": 10,
  "soldQuantity": 1,
  "remainingQuantity": 3
}
```

### List sold products

- `GET /api/products/sales?limit=100`
- Required header: `x-admin-password: <password>`
- Success `200`: array of sold product events ordered by newest sale first.

### Return sold product back to stock

- `POST /api/products/sales/:saleId/return`
- Required header: `x-admin-password: <password>`
- Success `200`:

```json
{
  "status": "ok",
  "saleId": 15,
  "productId": 10,
  "restoredQuantity": 1
}
```

## Notes and assumptions

- Import stores products in `products` and creates one row in `import_batches` for each import request.
- Parent-child relation is derived from payload order and `glavnaSifra` marker.
- `GET /api/products` returns only products that are currently in stock (`komada > 0`).
