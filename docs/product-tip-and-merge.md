## Tip polje i manuelno spajanje glavnih sifara

Dodate su minimalne izmene za:
- cuvanje `tip` vrednosti iz Web-ID JSON payload-a u `products` tabelu,
- prikaz `tip` u admin tabeli,
- admin akciju koja spaja numericku glavnu sifru sa prethodnim glavnim proizvodom iz istog importa.

### Sta je promenjeno

- Baza:
  - migracija v5 dodaje `products.tip` i indeks `idx_products_tip`
- Backend import:
  - parser cita `item.tip`
  - insert u `products` upisuje `tip`
- Backend proizvodi:
  - `GET /api/products` vraca i `tip`
  - dodat izracunati flag `can_merge_with_previous_main` za UI
  - novi admin endpoint:
    - `POST /api/products/:productId/merge-with-previous-main`
    - validira da je proizvod glavni (`parent_product_id IS NULL`), da je `sifra` numericka i da postoji prethodni glavni proizvod u istom `import_batch_id`
    - ako uspesno prodje, postavlja `parent_product_id` na prethodni glavni proizvod
- Frontend:
  - prikazuje kolonu `Tip`
  - u admin modu prikazuje dugme **"Spoji sa glavnim iznad"** samo kada je red pogodan za spajanje

### Napomene

- Spajanje je trajno u bazi (update `parent_product_id`), pa red vise nije samostalan glavni element.
- Endpoint je dostupan samo admin korisniku (postojeci `requireAdminAuth` middleware).
