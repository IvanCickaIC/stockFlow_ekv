## Auto merge glavne numericke sifre

Azurirano ponasanje za import i admin prikaz stanja proizvoda.

### Sta je promenjeno

- U `backend/src/services/web-id-import.service.js` glavni proizvod sa numerickom `sifra` vrednoscu se sada automatski vezuje (`parent_product_id`) za vec postojeci glavni proizvod sa istim `web_id_order` (`#`) unutar istog importa.
- Time se uklanja potreba da admin rucno klikce `Spoji sa glavnim iznad` za ove stavke odmah nakon importa.
- U `frontend/src/pages/IndexPage.vue` uklonjeno je dugme za rucno spajanje. Spajanje je iskljucivo automatsko tokom importa.
- Child stavke ostaju prikazane u expanded redu i mogu da budu vizuelno razlikovane od standardnih child stavki.
- U `frontend/src/pages/AdminPage.vue` admin ruta sada prikazuje samo login formu dok admin nije autentifikovan; tabela i admin alati se prikazuju tek nakon uspesnog logina.

### Napomene i pretpostavke

- Auto-merge kriterijum je: `isMainItem === true`, `sifra` je cisto numericka i postoji vec unet glavni proizvod sa istim `web_id_order` (`#`) u okviru istog batch importa.
- Dodatni fallback: ako `web_id_order` nije pouzdan, koristi se numericka vrednost `sifra` za pronalazak odgovarajuceg glavnog elementa.
- Child elementi ostaju vidljivi u stock prikazu samo kada imaju `komada > 0`, kao i ranije.
