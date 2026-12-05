# Ötletek – közös ötletfal két embernek

Élő oldal: https://gabor-webapp.pages.dev

Egyszerű webapp: belépés után mindketten felírhatjátok az ötleteiteket, és látjátok a másikét is
(szerző + dátum). Mindenki csak a saját ötletét tudja törölni.

Technika: Cloudflare Pages (statikus oldal + Functions) és Cloudflare D1 (SQLite adatbázis). Ingyenes csomagban elfut.

## Automatikus telepítés GitHub Actionsszel (ajánlott)

Minden push a `main` ágra feltölti az oldalt Cloudflare-re (`.github/workflows/deploy.yml`).
A D1 adatbázist és a Pages projektet is magától létrehozza. Egyszer kell beállítani:

1. Cloudflare API token: dash.cloudflare.com/profile/api-tokens → Create Token → Custom token.
   Jogosultságok: Account · Cloudflare Pages · Edit, Account · D1 · Edit, Account · Account Settings · Read.
2. GitHub repó → Settings → Secrets and variables → Actions → New repository secret:
   - `CLOUDFLARE_API_TOKEN` = a token
   - `USERS` = `daniel:Jelszo1,gabor:Jelszo2`
3. Actions → Deploy to Cloudflare → Run workflow.

## Telepítés kézzel, böngészőből (telefonról is megy)

1. A kód legyen egy GitHub repóban (pl. `gabor-webapp`).
2. dash.cloudflare.com → **Storage & Databases → D1** → Create → név: `otletek`.
3. **Workers & Pages → Create → Pages → Connect to Git** → válaszd a repót.
   Framework preset: None, Build command: üres, Build output directory: `public` → Save and Deploy.
4. A Pages projektben **Settings → Bindings → Add → D1 database**: Variable name `DB`, database `otletek`.
5. **Settings → Variables and Secrets → Add**, mindkettő típusa Secret:
   - `USERS` = `daniel:Jelszo1,gabor:Jelszo2`
   - `SESSION_SECRET` = hosszú véletlen szöveg
6. **Deployments** → a legutóbbi → **Retry deployment**, hogy a beállítások érvénybe lépjenek.

Az adatbázis táblája az első használatkor magától létrejön. Ezután minden push a `main` ágra automatikusan frissíti az oldalt.

## Telepítés parancssorból (alternatíva)

```bash
npm install && npx wrangler login
npx wrangler d1 create otletek      # database_id-t írd be a wrangler.toml.example-be, és nevezd át wrangler.toml-ra
npx wrangler pages project create gabor-webapp --production-branch main
npx wrangler pages secret put USERS --project-name gabor-webapp
npx wrangler pages secret put SESSION_SECRET --project-name gabor-webapp
npm run deploy
```

## Felhasználók módosítása

A `USERS` titkot írd át a Cloudflare felületen, majd Retry deployment.
Formátum: `nev:jelszo,nev2:jelszo2`. Aki kikerül a listából, azonnal kijelentkezik.

## Helyi futtatás

```bash
cp .dev.vars.example .dev.vars
npm run db:init:local
npm run dev            # http://localhost:8788
```

## Fájlok

- `public/index.html` – a teljes felület (sima HTML + JS)
- `functions/api/` – login, logout, me, ideas (lista, új, törlés, jóváhagyás), messages, orak, architektura
- `functions/api/orak.js` – Órák fül: heti óravállalás és saját stopper (munkamenetek).
  A hét hétfőtől vasárnapig tart (budapesti idő), egy munkamenet arra a hétre számít, amelyiken elindult.
  Lezárt hét vállalása nem módosítható; mindenki csak a saját lezárt munkamenetét törölheti.
- `claude_ora.mjs`, `data/claude_orak.json` – Claude fejlesztési órája. Claude maga indítja és állítja le,
  amikor ezen az appon dolgozik (`node claude_ora.mjs start "mit"` / `stop`). Belépés nem kell hozzá:
  a repóba ír, és a deployjal kerül ki; az Órák fülön külön sorban látszik.
- `architektura.mjs`, `architektura.dekl.json`, `ARCHITEKTURA.md` – az Architektúra fül és az agent-összefoglaló.
  A magyarázatok a `.dekl.json`-ban (kézzel), minden más a kódból jön. `node architektura.mjs` újragenerál,
  `… ellenoriz` jelzi az eltérést, `… keres <szó>` megmondja, hol van valami. A deploy is lefuttatja.
  Agenteknek: `CLAUDE.md`.
- `kuld.mjs` – üzenet / ötlet küldése parancssorból; a belépési adatok a `.env`-ben (nincs a git-ben).
- `public/logo.svg` – a logó (Dani és Gábor nevével); belőle készülnek a `public/icons/` ikonjai és a `favicon.png`. A
  telepíthetőséget (`manifest.webmanifest`, `sw.js`) Dani készítette.
- `functions/_auth.js` – aláírt session süti (HMAC), 400 napig érvényes, minden oldalbetöltéskor megújul
- `schema.sql` – adatbázis séma
- `.github/workflows/commit-ideas.yml` – 5 percenként feltölti az `ideas/` mappába azokat az ötleteket, amiket mindketten jóváhagytatok
