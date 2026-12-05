# Útmutató Claude-agenteknek ehhez a repóhoz

1. **Először az `ARCHITEKTURA.md`-t olvasd** (generált összefoglaló: mappák, fájlok, végpontok, táblák, parancsok).
   Kódot csak célzottan nyiss meg: `node architektura.mjs keres <szó>` megmondja, hol van (fájl:sor).
2. **Óra:** a munka elején `node claude_ora.mjs start "mit csinálsz"`, a végén `node claude_ora.mjs stop "mit csináltál"`.
   Ez a fejlesztési idő; az Órák fülön Claude sorában látszik.
3. **Változtatás után:** ha új fájl vagy mappa jött, írd be a magyarázatát az `architektura.dekl.json`-ba, majd
   `node architektura.mjs` (frissíti az összefoglalót) és `node architektura.mjs ellenoriz` (0 eltérés legyen).
4. **Helyi próba:** `.dev.vars` (minta: `.dev.vars.example`), majd `npm run dev` → http://localhost:8788.
5. **Élesítés:** push a `main` ágra (GitHub Actions). Az éles oldalra valódi jelszóval agent nem lép be.

## A projekt röviden

- **Mi ez:** Dani és Gábor közös webappja: ötletfal, üzenetküldő, órák, architektúra fül. Élő: https://gabor-webapp.pages.dev
- **Stack:** Cloudflare Pages (statikus `public/` + `functions/` API) és D1 adatbázis (`otletek`, binding `DB`). Keretrendszer nincs, sima HTML/JS.
- **Belépés:** felhasználók a `USERS` titokban (`nev:jelszo,...`), HMAC-aláírt süti, 400 napig él és minden oldalbetöltéskor megújul.
- **Adatbázis:** a táblák első használatkor jönnek létre (`functions/_db.js`), a `schema.sql` ugyanezt írja le.
- **Közös jóváhagyás:** ötlet csak akkor kerül GitHubra, ha mindketten jóváhagyták. A `commit-ideas.yml` 5 percenként az `ideas/` mappába írja, és lent az Ötleteink listához is hozzáadja.

## Szabályok

- Push előtt mindig `git pull --rebase`, mert ketten (és több Claude) dolgozunk ugyanazon a `main` ágon.
- Jelszót, tokent, `.dev.vars`-t soha ne commitolj. A titkok GitHub Secretsben és Cloudflare-en vannak.
- Minden push a `main`-re élesít, ezért push előtt próbáld ki helyben.
- Nagyobb, közös döntést igénylő ötletet előbb vegyél fel az appban, és várd meg, hogy mindketten jóváhagyjuk.

## Ötleteink

Ebből indulj ki: ezek a közösen jóváhagyott ötletek, ezek szerint fejlesztjük az appot. Új elem automatikusan kerül ide, ha mindketten jóváhagytunk egy ötletet az appban.

<!-- Az alábbi listát a commit-ideas.yml bővíti. -->
