# Ötletek – közös ötletfal két embernek

Egyszerű webapp: belépés után mindketten felírhatjátok az ötleteiteket, és látjátok a másikét is
(szerző + dátum). Mindenki csak a saját ötletét tudja törölni.

Technika: Cloudflare Pages (statikus oldal + Functions) és Cloudflare D1 (SQLite adatbázis). Ingyenes csomagban elfut.

## Telepítés (egyszer, kb. 10 perc)

Kell hozzá: Node.js 20+ és egy Cloudflare fiók.

```bash
npm install
npx wrangler login                       # megnyitja a böngészőt, engedélyezd

npx wrangler d1 create otletek           # kiírja a database_id-t
# -> másold be a database_id értékét a wrangler.toml-ba (IDE_JON_A_D1_ADATBAZIS_ID helyére)

npm run db:init                          # létrehozza a táblát a felhőben

npx wrangler pages project create gabor-webapp --production-branch main

npx wrangler pages secret put USERS --project-name gabor-webapp
# érték pl.: daniel:ErősJelszó1,gabor:ErősJelszó2

npx wrangler pages secret put SESSION_SECRET --project-name gabor-webapp
# érték: egy hosszú véletlen szöveg, pl. az `openssl rand -hex 32` kimenete

npm run deploy                           # kiírja az URL-t, pl. https://gabor-webapp.pages.dev
```

Az URL-t és a haverod nevét/jelszavát küldd el neki, és már használhatja is.

## Felhasználók módosítása

A `USERS` titkot írd felül új értékkel (`npx wrangler pages secret put USERS ...`), majd `npm run deploy`.
Formátum: `nev:jelszo,nev2:jelszo2`. Aki kikerül a listából, azonnal kijelentkezik.

## Helyi futtatás

```bash
cp .dev.vars.example .dev.vars
npm run db:init:local
npm run dev            # http://localhost:8788
```

## Fájlok

- `public/index.html` – a teljes felület (sima HTML + JS)
- `functions/api/` – login, logout, me, ideas (lista, új, törlés)
- `functions/_auth.js` – aláírt session süti (HMAC), 30 napig érvényes
- `schema.sql` – adatbázis séma
