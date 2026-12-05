# Útmutató Claude-agenteknek ehhez a repóhoz

1. **Először az `ARCHITEKTURA.md`-t olvasd** (generált összefoglaló: mappák, fájlok, végpontok, táblák, parancsok).
   Kódot csak célzottan nyiss meg: `node architektura.mjs keres <szó>` megmondja, hol van (fájl:sor).
2. **Óra:** a munka elején `node claude_ora.mjs start "mit csinálsz"`, a végén `node claude_ora.mjs stop "mit csináltál"`.
   Ez a fejlesztési idő; az Órák fülön Claude sorában látszik.
3. **Változtatás után:** ha új fájl vagy mappa jött, írd be a magyarázatát az `architektura.dekl.json`-ba, majd
   `node architektura.mjs` (frissíti az összefoglalót) és `node architektura.mjs ellenoriz` (0 eltérés legyen).
4. **Helyi próba:** `.dev.vars` (minta: `.dev.vars.example`), majd `npm run dev` → http://localhost:8788.
5. **Élesítés:** push a `main` ágra (GitHub Actions). Az éles oldalra valódi jelszóval agent nem lép be.
