## Main products table child expansion

Added a minimal click-to-expand behavior in `frontend/src/pages/IndexPage.vue`.

When a user clicks a main product row, a new row appears directly below it and lists direct child products for that main product.

Displayed child data is intentionally minimal:
- `sifra`
- `komada`

Behavior notes:
- Clicking the same row again collapses it.
- Only one expanded row is shown at a time.
- If a main product has no child products, it shows `Nema podelemenata`.

Implementation detail:
- Parent-child matching normalizes IDs before compare so it works when backend returns `id`/`parent_product_id` as different primitive types (e.g. string vs number).
