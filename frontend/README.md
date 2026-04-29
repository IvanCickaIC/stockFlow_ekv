# stockFlow Frontend

Frontend deo projekta zasnovan na Quasar + Vue.

## Svrha

Prikaz proizvoda iz backend API-ja:

- tabela glavnih proizvoda
- pretraga i osvezavanje
- prikaz child stavki kroz expand reda

## Pokretanje

Instalacija:

```bash
npm install
```

Dev server:

```bash
npm run dev
```

Build:

```bash
npm run build
```

Lint:

```bash
npm run lint
```

## API povezivanje

- Frontend koristi `/api/*` rute ka backend-u.
- U dev okruzenju proxy se podesava kroz `quasar.config.js`.
- Za development koristi se `frontend/.env.development`:
  - `FRONTEND_PORT` (fiksan frontend port)
  - `BACKEND_BASE_URL` (backend URL za dev proxy)
- Za production build koristi se `frontend/.env.production`:
  - `VITE_BACKEND_BASE_URL` (backend URL koji production frontend koristi za `/api` i `/uploads`)
- Dodatna dokumentacija: `../docs/README.md`.
