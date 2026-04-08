# GitHub initialization note

## What was configured

- Initialized Git repository at project root (`stockFlow`).
- Added root `.gitignore` for local/system artifacts and secrets.
- Connected remote `origin` to `git@github.com:IvanCickaIC/stockFlow_ekv.git`.
- Prepared branch as `main` and pushed initial commit.

## Files intentionally ignored

- `node_modules/`
- `.env` and local env variants
- common logs and build/cache outputs
- editor/system metadata

## Assumptions

- Versioned env template remains committed (for example `backend/.env.example`).
- Real secret files (for example `backend/.env`) stay local and untracked.

