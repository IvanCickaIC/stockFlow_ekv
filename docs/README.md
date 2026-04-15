# stockFlow Dokumentacija

Ovo je pojednostavljena dokumentacija za projekat.

## Sta prvo citati

1. `backend.md` - kompletan backend pregled (API, import, admin akcije, slike, migracije).
2. `api-integration.md` - precizan ugovor za druge programe i AI agente koji treba da citaju ili upisuju preko API-ja.
3. `frontend.md` - ponasanje glavne stranice i tabela prikaza.
4. `../README.md` - pokretanje projekta i osnovni workspace pregled.

## Cilj ove strukture

- manje fajlova i manje dupliranja
- jedan backend dokument kao izvor istine
- jednostavno za ljude i AI koji ulazi u projekat

## Pravilo za izmenu dokumentacije

- prvo se menja postojeci relevantan dokument (`backend.md`, `frontend.md`)
- novi docs fajl se pravi samo kada je nova tema zasebna celina (novi modul/feature)
- za male izmene se ne otvara novi docs fajl

## Pravilo za implementaciju koda

- prioritet je najjednostavnije i najcitljivije resenje
- ne dodavati nepotrebnu kompleksnost unapred
- ne dodavati hash/enkripciju/provere bez potrebe i bez jasnog zahteva
- postojeca obavezna validacija API ulaza ostaje (kada taj sloj postoji)
