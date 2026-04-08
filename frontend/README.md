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
- Dodatna dokumentacija: `../docs/README.md`.
