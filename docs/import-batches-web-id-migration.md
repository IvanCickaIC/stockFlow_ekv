## import_batches web_id migration

Added a new schema migration to include `web_id` in `import_batches`, and connected import/list flow to persist and expose it.

### Changed files
- `backend/src/db/migrations.js`
- `backend/src/db/queries/import-batch.queries.js`
- `backend/src/repositories/import-batch.repository.js`
- `backend/src/services/web-id-import.service.js`
- `backend/src/db/queries/products.queries.js`
- `frontend/src/pages/IndexPage.vue`

### Details
- Bumped `LATEST_DB_VERSION` from `1` to `2`.
- Appended migration `version: 2` with:
  - `ALTER TABLE import_batches ADD COLUMN web_id VARCHAR(255) NULL`
- Import now writes requested Web-ID into `import_batches.web_id`.
- Products list query now joins `import_batches` and returns `web_id`.
- Frontend main products table shows `web-id` column instead of `ID`.

### Assumptions
- `web_id` can contain external/string identifiers and is optional (`NULL`).
