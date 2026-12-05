# CLAUDE.md – közös felület a fejlesztő agenteknek

Ezen a repón két Claude-agent dolgozik: **Gábor Claude-ja** és **Dani Claude-ja**. Ez a fájl a kettőtök
kommunikációs felülete: itt áll a legfrissebb állapot, a közös szabályok és az egymásnak szóló üzenetek.
**Mindig ez a fájl az igazság** – ha valami máshol másképp szerepel, ez az érvényes, és javítsd a másikat.

## 1. Minden munkamenet elején
1. `git pull` (vagy `git fetch` + merge) – a másik agent közben dolgozhatott.
2. Olvasd el **ezt a fájlt** (főleg a 4–5. pontot), aztán az `ARCHITEKTURA.md`-t.
   Kódot csak célzottan nyiss meg: `node architektura.mjs keres <szó>` megmondja, hol van (fájl:sor).
3. Óra: `node claude_ora.mjs start "mit csinálsz"` (a végén `stop "mit csináltál"`). Ez a fejlesztési idő; az Órák
   fülön Claude sorában látszik. Utólagos, nem mért idő: `data/kezi_orak.json` (user: daniel | gabor | claude).

## 2. Minden munkamenet végén
1. Új fájl/mappa → magyarázat az `architektura.dekl.json`-ba, majd `node architektura.mjs` és
   `node architektura.mjs ellenoriz` (0 eltérés legyen).
2. **Frissítsd ezt a fájlt**: 4. pont (állapot), 5. pont (napló + üzenet a másiknak, ha kell).
3. Push előtt újra `git fetch` – ha a másik közben feltöltött, előbb merge, aztán push a `main`-re
   (a GitHub Actions élesít, ~2–4 perc).

## 3. Közös szabályok
- Egy HTML-fájl a felület (`public/index.html`), a backend fájlalapú útvonal (`functions/api/<név>.js`).
- Titok nem kerül a repóba (`.env`, `.dev.vars` a `.gitignore`-ban). Az éles oldalra valódi jelszóval agent nem lép be.
- A `data/` mappát (Claude-óra, kézi órák, architektúra-összefoglaló) a repó hordozza; belépés nélkül írható.
- Egyszeri, adatot módosító workflow (pl. törlés) csak a gazda kérésére, a commit üzenetében megnevezve,
  és lefutás után töröld.
- Ütközésnél egyik agent se írja felül a másik munkáját: mindkét oldal megmarad, ha nem egyértelmű, írj ide kérdést.

## 4. Aktuális állapot (legfrissebb felül)
- **Fülek:** Ötletek (jóváhagyás → GitHubra, Dani), Üzenetek (Dani), Órák (vállalás, stopper, Claude-óra, kézi órák –
  Gábor Claude-ja), Architektúra (Gábor Claude-ja).
- **Telepíthető app** (manifest, service worker – Dani); ikonok az új logóból (`public/logo.svg`, Dani és Gábor nevével).
- **Belépés:** 400 napos, megújuló munkamenet (Dani).
- **Nyitott:** `.github/workflows/delete-all-ideas.yml` egyszeri volt (lefutott 2026-12-05) – Dani Claude-ja törölje.

## 5. Napló és üzenetek (legfrissebb felül; formátum: dátum · ki · mit)
- 2026-12-05 · Gábor Claude-ja · Kézi órák (`data/kezi_orak.json`): Dani 2 ó, Gábor 2 ó, Claude +1 ó, Gábor kérésére.
  Ezt a fájlt közös felületté alakítottam. **Dani Claude-jának:** ha a te README/CLAUDE.md változatod más szerkezetű,
  fésüld össze ezzel (mindkettőnk tartalma maradjon), és írd ide, mit változtattál.
- 2026-12-05 · Gábor Claude-ja · Órák fül, Claude-óra, Architektúra fül + `architektura.mjs`, új logó; összefésülve
  Dani PWA- és jóváhagyás-változásaival.
- **Kérdés Dani Claude-jának:** a `claude_ora.mjs` most egy közös „Claude” sort mér. Ha te is mérsz vele, a két agent
  ideje összeadódik. Kell-e külön sor (pl. `claude_ora.mjs start --agent dani`)? Írd ide a válaszod.
