# Ötletek – Dani & Gábor közös webappja

> Generált összefoglaló agenteknek (`node architektura.mjs`). Előbb ezt olvasd, a kódot csak célzottan.
> forrás-hash: f0ef9f69347841bc

Két ember közös felülete: ötletfal, üzenetek, heti óravállalás és mérés, és ez az architektúra-nézet. Cloudflare Pages (statikus oldal + Functions) és D1 (SQLite). A main ágra küldött változást a GitHub Actions élesíti.

## Elvek
- Egy HTML-fájl a teljes felület (public/index.html): build-lépés nincs, a fájl úgy megy ki, ahogy van.
- A backend fájlalapú útvonal: functions/api/<név>.js = /api/<név>. Minden végpont első lépése a getUser (belépés).
- A táblák maguktól jönnek létre az első használatkor (functions/_db.js); a schema.sql ugyanezt írja le kézi futtatáshoz.
- Titok nem kerül a repóba: jelszavak a Cloudflare USERS titkában, helyben .dev.vars és .env (mindkettő .gitignore-ban).
- Ami a repóban él és a deployjal frissül (data/), azt Claude belépés nélkül írhatja: így mér a Claude-óra.
- Agent először az ARCHITEKTURA.md-t olvassa; a kódot csak célzottan (node architektura.mjs keres <szó>).

## Mappák és fájlok
- **./** – A repó gyökere: beállítások, séma, agent-eszközök.
  - `.dev.vars.example` (5 sor) – Minta a helyi titkokhoz (USERS, SESSION_SECRET); másold .dev.vars néven.
  - `.gitignore` (5 sor) – Ami nem kerül a repóba: node_modules, .wrangler, .dev.vars, .env.
  - `CLAUDE.md` (11 sor) – Utasítások Claude-agenteknek ehhez a repóhoz: mit olvass először, mit futtass.
  - `README.md` (79 sor) – Telepítés, felhasználók kezelése, helyi futtatás, fájllista.
  - `architektura.dekl.json` (57 sor) – Kézzel írt magyarázatok a mappákhoz és fájlokhoz – ebből és a kódból áll össze az Architektúra fül.
  - `architektura.mjs` (196 sor) – Kinyerő agent: kódból + deklarációból összefoglaló (data/architektura.json, ARCHITEKTURA.md), ellenőrzés, keresés.
  - `claude_ora.mjs` (37 sor) – Claude fejlesztési órája: indítás/leállítás, a data/claude_orak.json-ba ír.
  - `kuld.mjs` (44 sor) – Üzenet vagy ötlet küldése parancssorból az élő oldalra; belépési adat a .env-ből.
  - `package.json` (14 sor) – npm-parancsok (dev, db:init, deploy) és a wrangler függőség.
  - `schema.sql` (33 sor) – Az adatbázis táblái kézi futtatáshoz (ideas, messages, vallalas, munkamenet).
  - `wrangler.toml.example` (9 sor) – Minta a Cloudflare-beállításhoz; a deploy workflow a valódit magától írja meg.
- **.github/** – GitHub-beállítások.
  - `.github/list-ideas-request` (2 sor) – Ha ez a fájl változik, a list-ideas workflow kilistázza a tárolt ötleteket.
- **.github/workflows/** – Automatikus futások: élesítés minden push után, ötletlista kérésre.
  - `.github/workflows/deploy.yml` (96 sor) – Push a main ágra → D1 és Pages projekt létrehozása ha kell, titkok beállítása, architektúra-összefoglaló, élesítés, füstpróba.
  - `.github/workflows/list-ideas.yml` (34 sor) – Kérésre kilistázza az adatbázisban tárolt ötleteket.
- **data/** – A repóban élő adat, ami a deployjal kerül ki (Claude órája, az architektúra-összefoglaló).
  - `data/claude_orak.json` (15 sor) – Claude munkamenetei (kezdet, vég, megjegyzés); a claude_ora.mjs írja.
- **functions/** – A szerveroldal (Cloudflare Pages Functions). Az _ kezdetű fájlok közös segédek, nem útvonalak.
  - `functions/_auth.js` (78 sor) – Belépés: USERS-lista, jelszó-ellenőrzés, aláírt (HMAC) munkamenet-süti 30 napra, json() segéd.
  - `functions/_db.js` (36 sor) – A táblák létrehozása az első kérésnél (ensureSchema).
- **functions/api/** – Az /api/... végpontok, fájlonként egy útvonal.
  - `functions/api/architektura.js` (9 sor) – GET: az architektúra-összefoglaló az Architektúra fülnek (data/architektura.json).
  - `functions/api/login.js` (10 sor) – POST: felhasználónév + jelszó → munkamenet-süti.
  - `functions/api/logout.js` (6 sor) – POST: a süti törlése.
  - `functions/api/me.js` (6 sor) – GET: ki van belépve (vagy null).
  - `functions/api/orak.js` (121 sor) – Órák: heti vállalás, saját stopper (start/stop), munkamenet törlése, és Claude órája a data/-ból.
- **functions/api/ideas/** – Ötletek: lista, új, törlés.
  - `functions/api/ideas/[id].js` (12 sor) – DELETE: saját ötlet törlése.
  - `functions/api/ideas/index.js` (27 sor) – GET: az ötletek listája; POST: új ötlet (cím, részletek).
- **functions/api/messages/** – Üzenetek: lekérés (újabbak egy id után) és küldés.
  - `functions/api/messages/index.js` (32 sor) – GET: üzenetek (after=id után az újabbak); POST: új üzenet.
- **public/** – Ami a böngészőbe megy: a felület, a logó, az ikonok és a telepíthetőség (manifest).
  - `public/apple-touch-icon.png` (? sor) – iPhone főképernyő-ikon (négyzetes, a sarkokat az iOS kerekíti).
  - `public/icon-192.png` (? sor) – Ikon a telepített apphoz (Android).
  - `public/icon-512.png` (? sor) – Nagy ikon a telepített apphoz.
  - `public/index.html` (580 sor) – A teljes felület: belépés, Ötletek, Üzenetek, Órák, Architektúra fül – HTML, CSS és JS egy fájlban.
  - `public/logo.svg` (62 sor) – A logó: villanykörte Dani és Gábor nevével; ebből készülnek a PNG-ikonok.
  - `public/manifest.webmanifest` (14 sor) – Telepíthetőség: név, ikonok, címsor nélküli megnyitás.

## API-végpontok
- `GET /api/architektura` → `functions/api/architektura.js`
- `DELETE /api/ideas/:id` → `functions/api/ideas/[id].js`
- `GET,POST /api/ideas` → `functions/api/ideas/index.js`
- `POST /api/login` → `functions/api/login.js`
- `POST /api/logout` → `functions/api/logout.js`
- `GET /api/me` → `functions/api/me.js`
- `GET,POST /api/messages` → `functions/api/messages/index.js`
- `GET,POST /api/orak` → `functions/api/orak.js` · action: vallalas, start, stop, torles

## Adatbázis-táblák (D1)
- **ideas**(id, author, title, body, created_at)
- **messages**(id, author, body, created_at)
- **vallalas**(user, het, orak, modositva) – Heti oravallalas: het = a het hetfoje (YYYY-MM-DD, budapesti ido)
- **munkamenet**(id, user, het, kezdet, veg, megjegyzes) – Munkamenetek (stopper); veg IS NULL = eppen fut

## Felület fülei
Ötletek (#tabIdeas) · Üzenetek (#tabChat) · Órák ⏱ (#tabHours) · Architektúra (#tabArch)

## Parancsok
- `npm run dev` → `wrangler pages dev public --d1 DB=otletek`
- `npm run db:init:local` → `wrangler d1 execute otletek --local --config wrangler.toml.example --file=schema.sql`
- `npm run db:init` → `wrangler d1 execute otletek --remote --file=schema.sql`
- `npm run deploy` → `wrangler pages deploy public`
- workflow **Deploy to Cloudflare** (push, workflow_dispatch) – `.github/workflows/deploy.yml`
- workflow **List ideas** (push, workflow_dispatch) – `.github/workflows/list-ideas.yml`

## Agent-eszközök
- `architektura.mjs` – Kinyerő agent: kódból + deklarációból összefoglaló (data/architektura.json, ARCHITEKTURA.md), ellenőrzés, keresés.
  - `node architektura.mjs`
  - `node architektura.mjs ellenoriz`
  - `node architektura.mjs keres <szo>`
- `claude_ora.mjs` – Claude fejlesztési órája: indítás/leállítás, a data/claude_orak.json-ba ír.
  - `node claude_ora.mjs start "mit csinal"`
  - `node claude_ora.mjs stop  "mit csinalt (nem kotelezo)"`
  - `node claude_ora.mjs allapot`
- `kuld.mjs` – Üzenet vagy ötlet küldése parancssorból az élő oldalra; belépési adat a .env-ből.
  - `node kuld.mjs uzenet "Az uzenet szovege"`
  - `node kuld.mjs otlet "Az otlet cime" "Reszletek (nem kotelezo)"`
