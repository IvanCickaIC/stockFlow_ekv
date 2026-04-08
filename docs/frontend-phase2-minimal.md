# Frontend phase 2 (minimal Quasar)

Implemented a minimal Quasar frontend under `frontend/` that shows products from backend on the default page.

## What was added

- `frontend/` initialized with Vite + Vue + Quasar.
- Central API client in `frontend/src/api/http.js` (axios).
- Products API module in `frontend/src/api/products.api.js`.
- Default page (`frontend/src/App.vue`) renders a `QTable` with product rows from:
  - `GET /api/products?limit=<n>`

## Behavior

- On page load, frontend fetches products from backend.
- Button `Osvezi` reloads data.
- `Limit` input controls query parameter sent to backend.
- Error banner is shown when API call fails.

## Run commands

- Dev server:
  - `npm run --prefix frontend dev`
- Build:
  - `npm run --prefix frontend build`

## Environment

- API base URL is configurable with `VITE_API_BASE_URL`.
- Default API base URL fallback is `http://localhost:3001`.
