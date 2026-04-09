## Web-ID duplicate import guard

Added backend protection for duplicate Web-ID imports.

### What changed

- Added `SELECT_IMPORT_BATCH_BY_WEB_ID` query in `backend/src/db/queries/import-batch.queries.js`.
- Added `findImportBatchByWebId` repository helper in `backend/src/repositories/import-batch.repository.js`.
- Updated `importFromWebId` in `backend/src/services/web-id-import.service.js` to check existing `web_id` before import.
- If Web-ID already exists, service throws a typed domain error with a user-friendly message.
- Updated `backend/src/controllers/import.controller.js` to return `409` with API message when duplicate is detected.

### Behavior

- First import of a Web-ID works as before.
- Re-import of the same Web-ID now returns:
  - HTTP status: `409`
  - Message: `Nije moguce ponovo ubaciti Web-ID <value>, vec postoji u bazi.`

### Notes

- Existing frontend import flow already displays `message` from non-OK responses, so no frontend code changes were required.
