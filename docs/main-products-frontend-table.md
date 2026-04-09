## Main Products Frontend Table

Added a minimal frontend overview page for main products in Quasar.

## Visual refresh (IndexPage)

- Replaced generic section title with a centered contextual title (`Prikaz proizvoda na stanju` / sold mode variant).
- Moved stock search input to header right side and added a search icon inside input.
- Improved table readability with stronger header contrast and alternating body row backgrounds.
- Kept existing product loading, filtering, admin actions, and expand-row behavior unchanged.

### What changed

- Updated `frontend/src/pages/IndexPage.vue` to show a `q-table` instead of the default logo page.
- Data is loaded from `GET /api/products?limit=1000`.
- Only main products are shown by filtering records where `parent_product_id === null`.
- Added basic states for loading and API error display.
- Added table search (`filter`) for quick lookup.
- Changed first visible row style to a slightly different background color.
- Table shows `ID` column from product row.
- Displayed `komada` as whole number (no decimal point).

### Dev behavior

- Updated `frontend/quasar.config.js` with `devServer.proxy` so requests from frontend to `/api/*` are proxied to `http://localhost:3001`.

### Assumptions

- Main products are rows without a parent relation (`parent_product_id` is `null`).
- Existing backend endpoint `/api/products` remains unchanged.
