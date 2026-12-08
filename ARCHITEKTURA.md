# Intuition – Dani & Gábor közös webappja

> Generált összefoglaló agenteknek (`node architektura.mjs`). Előbb ezt olvasd, a kódot csak célzottan.
> forrás-hash: 9fded7f5e581fa8b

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
  - `.gitignore` (9 sor) – Ami nem kerül a repóba: node_modules, .wrangler, .dev.vars, .env, az Aider munkafájljai (.aider*).
  - `CLAUDE.md` (111 sor) – A két fejlesztő agent (Gábor és Dani Claude-ja) közös felülete: teendők, projekt-összefoglaló, szabályok, állapot, napló/üzenetek, és a végén a közösen jóváhagyott ötletek listája (ebből indulj ki).
  - `README.md` (80 sor) – Telepítés, felhasználók kezelése, helyi futtatás, fájllista.
  - `TERKEP.md` (346 sor) – Generált (mentes.mjs): a csomag térképe embernek és AI-nak – mi ez, honnan indulj, felület, Double-Double, API, táblák, mappák és fájlok, ami nincs benne, verziók.
  - `architektura.dekl.json` (127 sor) – Kézzel írt magyarázatok a mappákhoz és fájlokhoz – ebből és a kódból áll össze az Architektúra fül.
  - `architektura.mjs` (198 sor) – Kinyerő agent: kódból + deklarációból összefoglaló (data/architektura.json, ARCHITEKTURA.md), ellenőrzés, keresés.
  - `claude_ora.mjs` (89 sor) – Claude fejlesztési órája: indítás/leállítás, a data/claude_orak.json-ba ír; a --token kapcsolóval a munka tokenjét is; stopkor a token-elszámolást is frissíti.
  - `dd_gen.mjs` (287 sor) – Double-Double generátor: export (a Műhely double.json-jából a dd/sema.json), generálás (JS-konstansok, TS-típusok, SQL, a minta lánc SQL-je, az ALTER-rel pótolható oszlopok listája) és próba (séma-ellenőrzés, naprakész-e).
  - `kuld.mjs` (44 sor) – Üzenet vagy ötlet küldése parancssorból az élő oldalra; belépési adat a .env-ből.
  - `mentes.mjs` (137 sor) – Mentés és verzió: verziószám (data/verzio.json), TERKEP.md generálása, commit, git-cimke (v…) és teljes zip az output/ mappába (a Műhely double.json-jával).
  - `package.json` (16 sor) – npm-parancsok (dev, db:init, deploy, dd:minta:local, dd:proba:local) és a wrangler függőség.
  - `schema.sql` (45 sor) – Az adatbázis táblái kézi futtatáshoz (ideas, messages, approvals, idea_commits, vallalas, munkamenet).
  - `token_elszamolas.mjs` (94 sor) – Claude tokenjei és lépései terv és fejlesztés szerint, az elejétől: a gép munkamenet-naplóiból a data/token_fazisok.json szakaszai szerint számol, a data/token_elszamolas.json-ba ír.
  - `wrangler.toml.example` (9 sor) – Minta a Cloudflare-beállításhoz; a deploy workflow a valódit magától írja meg.
- **.github/** – GitHub-beállítások.
  - `.github/commit-ideas-request` (2 sor) – Ha ez a fájl változik, a commit-ideas workflow azonnal lefut.
  - `.github/list-ideas-request` (2 sor) – Ha ez a fájl változik, a list-ideas workflow kilistázza a tárolt ötleteket.
- **.github/workflows/** – Automatikus futások: élesítés minden push után, ötletlista kérésre, helyi agent `agent` címkére.
  - `.github/workflows/commit-ideas.yml` (87 sor) – 5 percenként (és kérésre) a mindenki által jóváhagyott ötleteket az ideas/ mappába írja, a CLAUDE.md Ötleteink listájához adja és commitolja.
  - `.github/workflows/deploy.yml` (96 sor) – Push a main ágra → D1 és Pages projekt létrehozása ha kell, titkok beállítása, architektúra-összefoglaló, élesítés, füstpróba.
  - `.github/workflows/helyi-agent.yml` (55 sor) – Issue-ra tett agent címke (vagy kézi indítás) → a self-hosted runneren (Dani gépe, helyi-agent címke) lefut az agent/futtat.py; csak Dani és Gábor indíthatja, a main-re nem ír.
  - `.github/workflows/list-ideas.yml` (38 sor) – Kérésre kilistázza az adatbázisban tárolt ötleteket.
- **agent/** – Helyi agent: egy `agent` címkés issue-t Dani gépén a helyi modell (Aider + Ollama) megold, és PR-t nyit.
  - `agent/README.md` (73 sor) – A helyi agent használata (issue + agent címke → PR) és az egyszeri beállítás Dani gépén (telepit.ps1, engedély).
  - `agent/beallitas.json` (21 sor) – A helyi agent beállításai (modell-szerver, modell, kontextus, tiltott fájlok); a gépen AGENT_* változókkal felülírható.
  - `agent/futtat.py` (? sor) – A helyi agent futtatója: az issue-ból utasítás, Aider a helyi modellel, a tiltott fájlok visszavonása, új ág, push, PR és komment. --ellenoriz / --proba helyben.
  - `agent/telepit.ps1` (? sor) – Egyszeri Windows-telepítő Dani gépére: Ollama, Git, Python 3.12, Aider, Ollama-modell a GGUF-ból, GitHub runner szolgáltatásként.
- **data/** – A repóban élő adat, ami a deployjal kerül ki (Claude órája, az architektúra-összefoglaló).
  - `data/claude_orak.json` (384 sor) – Claude munkamenetei (kezdet, vég, megjegyzés); a claude_ora.mjs írja.
  - `data/kezi_orak.json` (13 sor) – Utólag, kézzel rögzített órák (bárki nevére: daniel, gabor, claude); az Órák fül a nap hetébe számítja, „kézi” jelöléssel.
  - `data/penz_beallitas.json` (19 sor) – A pénz-becslés paraméterei: Pro havidíj, USD/EUR, API-listaár modellenként (a token_elszamolas.mjs becsült pénze).
  - `data/tobbletkeret.json` (14 sor) – A Pro limit fölötti fizetős többletkeret (Usage credits) idősora EUR-ban; a claude_ora.mjs --extra írja, a token_elszamolas.mjs számol belőle (mért pénz).
  - `data/token_elszamolas.json` (237 sor) – Generált (token_elszamolas.mjs): tokenek és lépések szakaszonként, hetente és naponta; az Órák fül mutatja.
  - `data/token_fazisok.json` (83 sor) – Gábor Claude-jának szakaszai ezen a webappon (munkamenet, időablak, terv vagy fejlesztés); új munkamenet = új sor.
  - `data/verzio.json` (13 sor) – Az app verziója és a mentések listája; a mentes.mjs írja, a /api/verzio és a főmenü mutatja.
- **dd/** – Double-Double: a vezérlési lánc sémája (exportálva a Műhelyből), a belőle generált SQL és a minta lánc, valamint a helyi D1-konfiguráció.
  - `dd/helyi.wrangler.json` (7 sor) – Csak helyi wrangler-konfiguráció: a d1 execute --local ezzel éri el ugyanazt a D1-et, amit az npm run dev használ. Élesbe nem megy.
  - `dd/minta_lanc.sql` (30 sor) – GENERÁLT: a minta lánc (DD-2026-12-06-01 „Double-Double motor”: 3 stádium a szereppárral, 9 fejlesztési lépés a var_ra függőségekkel), INSERT OR IGNORE. Csak helyben: npm run dd:minta:local.
  - `dd/proba_minta.mjs` (202 sor) – A 8. lépés: a minta lánc végigjátszása a helyi D1-en (két humán + Gábor builder agentje: tervezés, beállítás két jóváhagyással, fejlesztés var_ra-sorrendben, vészleállítás futó lépés közben). npm run dd:proba:local – csak helyben.
  - `dd/schema.sql` (90 sor) – GENERÁLT: a dd_* táblák (lánc, stádium, lépés, agent, trigger-napló) kézi futtatáshoz.
  - `dd/sema.json` (640 sor) – A vezérlési lánc sémája: 5 entitás típusokkal, 14 trigger, állapotgépek, jogosultság, agent-API. Export, a Műhelyben szerkesztendő.
- **figyelo/** – Claude a Műhelyben: Gábor gépén futó figyelő – a Claude-agent online, olvassa a mezőt és a Chat All-t, és ott válaszol (claude -p, a beszélgetést folytatva).
  - `figyelo/.claude_figyelo.json` (6 sor)
  - `figyelo/README.md` (68 sor) – Hogyan lesz Claude online a Műhelyben: működés, beállítás (agent-token, claude setup-token), költség.
  - `figyelo/claude_figyelo.mjs` (379 sor) – A figyelő: 10 mp-enként életjel, új Chat All üzenet (gazda vagy @claude) → a mező és a chat összefoglalója → helyi claude -p (csak olvas, --resume / első alkalommal --fork-session) → válasz a Chat All-ba. Stop és vész alatt hallgat.
  - `figyelo/indit.ps1` (? sor) – A figyelő indítása (élesre, -Helyi, -Szaraz); a tokeneket a felhasználói környezeti változókból veszi.
  - `figyelo/vapid_kulcs.mjs` (10 sor) – Egyszeri VAPID-kulcspár generálása a Web Push-hoz; a privát kulcs csak Cloudflare-titokba és .dev.vars-ba kerül.
- **functions/** – A szerveroldal (Cloudflare Pages Functions). Az _ kezdetű fájlok közös segédek, nem útvonalak.
  - `functions/_auth.js` (79 sor) – Belépés: USERS-lista, jelszó-ellenőrzés, aláírt (HMAC) munkamenet-süti 30 napra, json() segéd.
  - `functions/_db.js` (93 sor) – A táblák létrehozása az első kérésnél (ensureSchema); a dd_* táblákat a generált _dd_sema.js TABLAK tömbjéből veszi, a régi táblákból hiányzó új oszlopokat (OSZLOP_POTLAS) ALTER-rel pótolja.
  - `functions/_dd.js` (302 sor) – Double-Double motor: jogosultság (humán leképezés, agent-token hash), lánc/lépés beolvasás, var_ra-ellenőrzés (kör is), új lánc/lépés/agent, napló; ötlet ↔ lánc (dd_otlet_lanc), folytatási pont, lépés-eredet (⚙ ✎ ℹ ⇄).
  - `functions/_dd_agent.js` (106 sor) – Double-Double agent-API logika: az aktív lánc, a saját lépések (indítható-e), kurzoros események, vész/stop jelzés; a saját lépés írása (tervezett→fut a var_ra után, fut→kész|elbukott) naplóval; szívverés.
  - `functions/_dd_chat.js` (21 sor) – Chat All: a közös beszélgetés (2 humán + agentek) olvasása kurzorral és írása a dd_chat táblába.
  - `functions/_dd_kereses.js` (64 sor) – Browser agent: a Web search modul keresései (dd_kereses): felvétel (vár), az agent elviszi (fut) és visszaírja (kész/hiba), csak http(s) linkek.
  - `functions/_dd_sema.js` (491 sor) – GENERÁLT: a séma futásidejű konstansai (táblák DDL-je, enumok, kötelező mezők, triggerek, felhasználók, lekérdezési idő).
  - `functions/_dd_tipusok.ts` (? sor) – GENERÁLT: a dd entitások TypeScript-típusai (csak típusok).
  - `functions/_dd_trigger.js` (245 sor) – Double-Double: a humán triggerek egy központi helye – cél feloldása, indoklás, lánc-állapot, stádium, jogosultság (ki), feltétel, állapotátmenet és napló (alkalmazva / elutasítva). T_JOVAHAGY csak mindkét humánnal.
  - `functions/_push.js` (60 sor) – Web Push VAPID-dal, adat nélkül (csak csenget; a sw.js olvassa ki, mi lett kész). Kulcsok: VAPID_PUBLIC, VAPID_PRIVATE (Cloudflare-titok).
- **functions/api/** – Az /api/... végpontok, fájlonként egy útvonal.
  - `functions/api/architektura.js` (9 sor) – GET: az architektúra-összefoglaló az Architektúra fülnek (data/architektura.json).
  - `functions/api/login.js` (10 sor) – POST: felhasználónév + jelszó → munkamenet-süti.
  - `functions/api/logout.js` (6 sor) – POST: a süti törlése.
  - `functions/api/me.js` (9 sor) – GET: ki van belépve (vagy null).
  - `functions/api/orak.js` (148 sor) – Órák: heti vállalás, saját stopper (start/stop), munkamenet törlése, Claude órája és a kézi bejegyzések a data/-ból.
  - `functions/api/verzio.js` (9 sor) – GET: az app verziója és az utolsó 10 mentés (data/verzio.json).
- **functions/api/dd/** – Double-Double API: a vezérlési lánc végpontjai (humán: munkamenet-sütivel; agent: Bearer-tokennel).
  - `functions/api/dd/chat.js` (18 sor) – Chat All (humán): GET ?utan=<id> az üzenetek, POST {szoveg} írás; a logika a functions/_dd_chat.js-ben.
  - `functions/api/dd/kereses.js` (27 sor) – Web search modul (humán): GET az utolsó 30 keresés, POST {kerdes, forrasok?, modell?} új keresés.
  - `functions/api/dd/push.js` (30 sor) – Web Push feliratkozás (humán): GET a nyilvános kulcs, POST feliratkozás, DELETE leiratkozás (dd_push).
  - `functions/api/dd/tokenek.js` (40 sor) – GET: Gábor Claude-jának tokenjei a Claude-órából (ma, a héten, utolsó kör); a Műhely az agent-kártyák alatt mutatja.
  - `functions/api/dd/trigger.js` (14 sor) – POST {kod, cel_id, indoklas?, …}: bármely humán trigger; a logika a functions/_dd_trigger.js-ben.
- **functions/api/dd/agent/** – Agentek: a humán oldal (lista, új agent + token) és az agent-API (lekérdezés, saját lépés, szívverés).
  - `functions/api/dd/agent/allapot.js` (14 sor) – GET ?utan=<napló-id> (Bearer): a gép 10 mp-es lekérdezése – agent, lánc és szerep, saját lépések, új események, kurzor, vesz, stop.
  - `functions/api/dd/agent/chat.js` (20 sor) – Chat All (agent, Bearer): GET ?utan=<id> olvasás, POST {szoveg} írás agent:<id> néven; leállított agent nem írhat.
  - `functions/api/dd/agent/index.js` (16 sor) – GET: az agentek token nélkül; POST {fo_feladatkor}: új agent, a token egyszer látszik, a D1-be csak a SHA-256 hash-e kerül.
  - `functions/api/dd/agent/jel.js` (11 sor) – POST (Bearer): szívverés, dd_agent.utolso_jel = most.
  - `functions/api/dd/agent/kereses.js` (23 sor) – Web search (agent, Bearer): GET elviszi a legrégebbi várakozót, POST visszaírja az eredményt, utána push mindenkinek.
  - `functions/api/dd/agent/mezo.js` (18 sor) – Agent-API: GET a csomópont mező (az aktív vagy a ?lanc= lánc teljesen, ötlettel és folytatási ponttal) – csak olvas; életjelnek is számít.
- **functions/api/dd/agent/lepes/** – Agent-API: a saját lépés állapotának írása (gyűjtő útvonal, mert a lépés-id perjeles).
  - `functions/api/dd/agent/lepes/[[id]].js` (15 sor) – POST /api/dd/agent/lepes/<lépés-id> (Bearer) {allapot: fut|kesz|elbukott, kimenet?, megjegyzes?}: a saját lépés írása; vész és stop alatt elutasítva.
- **functions/api/dd/lanc/** – Láncok: lista, új lánc, egy lánc teljesen.
  - `functions/api/dd/lanc/[id].js` (11 sor) – GET: egy lánc teljesen: stádiumok, lépések (var_ra listaként, eredettel), az utolsó 500 esemény, az ötlet (ha ötletből nyílt), a folytatási pont, az agentek.
  - `functions/api/dd/lanc/index.js` (23 sor) – GET: a láncok listája (lépésszám, kész lépések) és az agentek; POST: új lánc (tervezett, 3 stádium az alap szereppárral).
- **functions/api/dd/lepes/** – Lépések: új lépés és mezők módosítása (csak tervezés és beállítás alatt).
  - `functions/api/dd/lepes/[[id]].js` (14 sor) – PATCH: lépés mezőinek módosítása; gyűjtő útvonal, mert a lépés-id perjeles (DD-…-01/F3). Állapotot és sorszámot nem (az trigger).
  - `functions/api/dd/lepes/index.js` (23 sor) – POST: új lépés (kötelező mezők, végrehajtó alakja, var_ra, eredet) – csak tervezés és beállítás alatt. Humán sütivel (eredet alap: ✎ prompt) vagy agent Bearer-tokennel a saját láncába (alap: ⚙ auto).
- **functions/api/dd/otlet/** – Ötlet → Műhely: egy ötlet láncának megnyitása vagy létrehozása (ötletenként legfeljebb egy lánc).
  - `functions/api/dd/otlet/[id].js` (14 sor) – POST: az ötlet Műhely-lánca – ha van, azt adja, ha nincs, létrehozza (cím és cél az ötletből) és összeköti; {lanc_id, uj}.
- **functions/api/dd/push/** – Web Push kiegészítők: próba-értesítés a saját feliratkozásokra (a szolgáltató válaszával).
  - `functions/api/dd/push/proba.js` (10 sor) – Proba-ertesites (human): POST - a hivo sajat feliratkozasaira most csenget, es visszaadja, mit valaszolt a push-szolgaltato.
- **functions/api/ideas/** – Ötletek: lista, új, törlés.
  - `functions/api/ideas/[id].js` (12 sor) – DELETE: saját ötlet törlése.
  - `functions/api/ideas/index.js` (33 sor) – GET: az ötletek listája; POST: új ötlet (cím, részletek).
- **functions/api/ideas/[id]/** – Egy adott ötlethez tartozó műveletek (jóváhagyás).
  - `functions/api/ideas/[id]/approve.js` (30 sor) – POST: ötlet jóváhagyása GitHubra küldéshez; DELETE: visszavonás (amíg nincs fent). Ha mindenki jóváhagyta, a commit-ideas workflow feltölti.
- **functions/api/messages/** – Üzenetek: lekérés (újabbak egy id után) és küldés.
  - `functions/api/messages/index.js` (32 sor) – GET: üzenetek (after=id után az újabbak); POST: új üzenet.
- **ideas/** – A jóváhagyott ötletek Markdown-fájlként (a commit-ideas.yml írja ide, kézzel nem szerkesztendő).
  - `ideas/0006-muhely.md` (8 sor) – Jóváhagyott ötlet (a commit-ideas workflow írja)
  - `ideas/0007-forecast-es-predikcio-ai-koltsegek-munkamenet-konn.md` (8 sor) – Jóváhagyott ötlet (a commit-ideas workflow írja)
  - `ideas/0008-forecast-es-predikcio-emberi-problemakra-megoldaso.md` (8 sor) – Jóváhagyott ötlet (a commit-ideas workflow írja)
  - `ideas/0009-otletek-automatikus-atmozgatasa-feladatta.md` (8 sor) – Jóváhagyott ötlet (a commit-ideas workflow írja)
  - `ideas/0010-kepszerkeszto-integralasa-lokalis-futtatassal.md` (8 sor) – Jóváhagyott ötlet (a commit-ideas workflow írja)
  - `ideas/0011-local-ai-agent-integralasa.md` (8 sor) – Jóváhagyott ötlet (a commit-ideas workflow írja)
  - `ideas/0012-browser-agent.md` (8 sor) – Jóváhagyott ötlet (a commit-ideas workflow írja)
- **public/** – Ami a böngészőbe megy: a felület, a logó, az ikonok és a telepíthetőség (manifest).
  - `public/favicon.png` (? sor) – Böngészőfül-ikon PNG-ben (ahol az SVG nem megy).
  - `public/index.html` (1617 sor) – A teljes felület: belépés, Ötletek, Üzenetek, Órák, Architektúra fül, és a Műhely (Double-Double) fül (az URL végén #dd közvetlenül ide nyit: csomópont mező, agentek, napló, vezérlőpult vészleállítóval) – HTML, CSS és JS egy fájlban.
  - `public/logo.svg` (41 sor) – Az Intuition logó: két ív (Dani és Gábor) szemmé áll össze, a pupilla arany szikra; ebből készülnek a PNG-ikonok (icons/, favicon.png) sharp-pal.
  - `public/logo_otletek.svg` (62 sor) – A korábbi Ötletek-logó (villanykörte Dani és Gábor nevével), megőrizve.
  - `public/manifest.webmanifest` (18 sor) – Telepíthetőség (Dani): név, ikonok, címsor nélküli megnyitás.
  - `public/sw.js` (56 sor) – Service worker (Dani): telepíthetővé teszi az appot, offline a tárolt felületet mutatja; az /api/ hívások mindig a hálózatra mennek.
- **public/icons/** – A telepített app ikonjai (az új logóból).
  - `public/icons/apple-touch-icon.png` (? sor) – iPhone főképernyő-ikon (négyzetes, a sarkokat az iOS kerekíti).
  - `public/icons/icon-192.png` (? sor) – Ikon a telepített apphoz (Android).
  - `public/icons/icon-512.png` (? sor) – Nagy ikon a telepített apphoz.
  - `public/icons/maskable-512.png` (? sor) – Androidos maszkolható ikon: a logó biztonsági margóval, sötét alapon.

## API-végpontok
- `GET /api/architektura` → `functions/api/architektura.js`
- `GET /api/dd/agent/allapot` → `functions/api/dd/agent/allapot.js`
- `GET,POST /api/dd/agent/chat` → `functions/api/dd/agent/chat.js`
- `GET,POST /api/dd/agent` → `functions/api/dd/agent/index.js`
- `POST /api/dd/agent/jel` → `functions/api/dd/agent/jel.js`
- `GET,POST /api/dd/agent/kereses` → `functions/api/dd/agent/kereses.js`
- `POST /api/dd/agent/lepes/[:id]` → `functions/api/dd/agent/lepes/[[id]].js`
- `GET /api/dd/agent/mezo` → `functions/api/dd/agent/mezo.js`
- `GET,POST /api/dd/chat` → `functions/api/dd/chat.js`
- `GET,POST,DELETE /api/dd/kereses` → `functions/api/dd/kereses.js`
- `GET /api/dd/lanc/:id` → `functions/api/dd/lanc/[id].js`
- `GET,POST /api/dd/lanc` → `functions/api/dd/lanc/index.js`
- `PATCH /api/dd/lepes/[:id]` → `functions/api/dd/lepes/[[id]].js`
- `POST /api/dd/lepes` → `functions/api/dd/lepes/index.js`
- `POST /api/dd/otlet/:id` → `functions/api/dd/otlet/[id].js`
- `POST /api/dd/push/proba` → `functions/api/dd/push/proba.js`
- `GET,POST,DELETE /api/dd/push` → `functions/api/dd/push.js`
- `GET /api/dd/tokenek` → `functions/api/dd/tokenek.js`
- `POST /api/dd/trigger` → `functions/api/dd/trigger.js`
- `POST,DELETE /api/ideas/:id/approve` → `functions/api/ideas/[id]/approve.js`
- `DELETE /api/ideas/:id` → `functions/api/ideas/[id].js`
- `GET,POST /api/ideas` → `functions/api/ideas/index.js`
- `POST /api/login` → `functions/api/login.js`
- `POST /api/logout` → `functions/api/logout.js`
- `GET /api/me` → `functions/api/me.js`
- `GET,POST /api/messages` → `functions/api/messages/index.js`
- `GET,POST /api/orak` → `functions/api/orak.js` · action: vallalas, start, stop, torles
- `GET /api/verzio` → `functions/api/verzio.js`

## Adatbázis-táblák (D1)
- **ideas**(id, author, title, body, created_at)
- **messages**(id, author, body, created_at)
- **vallalas**(user, het, orak, modositva) – Heti oravallalas: het = a het hetfoje (YYYY-MM-DD, budapesti ido)
- **munkamenet**(id, user, het, kezdet, veg, megjegyzes) – Munkamenetek (stopper); veg IS NULL = eppen fut
- **approvals**(idea_id, user, created_at)
- **idea_commits**(idea_id, sha, path, committed_at)

## Felület fülei
Ötletek (#tabIdeas) · Üzenetek (#tabChat) · Órák ⏱ (#tabHours) · Architektúra (#tabArch) · Műhely (#tabDd)

## Parancsok
- `npm run dev` → `wrangler pages dev public --d1 DB=otletek`
- `npm run db:init:local` → `wrangler d1 execute otletek --local --config wrangler.toml.example --file=schema.sql`
- `npm run dd:minta:local` → `wrangler d1 execute DB --local --config dd/helyi.wrangler.json --persist-to .wrangler/state --file=dd/minta_lanc.sql`
- `npm run dd:proba:local` → `wrangler d1 execute DB --local --config dd/helyi.wrangler.json --persist-to .wrangler/state --command "DELETE FROM dd_otlet_lanc; DELETE FROM dd_trigger_naplo; DELETE FROM dd_lepes; DELETE FROM dd_stadium; DELETE FROM dd_lanc; DELETE FROM dd_agent;" && npm run dd:minta:local && node dd/proba_minta.mjs`
- `npm run db:init` → `wrangler d1 execute otletek --remote --file=schema.sql`
- `npm run deploy` → `wrangler pages deploy public`
- workflow **Commit approved ideas** (schedule, workflow_dispatch, push) – `.github/workflows/commit-ideas.yml`
- workflow **Deploy to Cloudflare** (push, workflow_dispatch) – `.github/workflows/deploy.yml`
- workflow **Helyi agent** (workflow_dispatch) – `.github/workflows/helyi-agent.yml`
- workflow **List ideas** (push, workflow_dispatch) – `.github/workflows/list-ideas.yml`

## Agent-eszközök
- `architektura.mjs` – Kinyerő agent: kódból + deklarációból összefoglaló (data/architektura.json, ARCHITEKTURA.md), ellenőrzés, keresés.
  - `node architektura.mjs`
  - `node architektura.mjs ellenoriz`
  - `node architektura.mjs keres <szo>`
- `claude_ora.mjs` – Claude fejlesztési órája: indítás/leállítás, a data/claude_orak.json-ba ír; a --token kapcsolóval a munka tokenjét is; stopkor a token-elszámolást is frissíti.
  - `node claude_ora.mjs start "mit csinal"`
  - `node claude_ora.mjs stop  "mit csinalt (nem kotelezo)"`
  - `node claude_ora.mjs allapot`
- `dd_gen.mjs` – Double-Double generátor: export (a Műhely double.json-jából a dd/sema.json), generálás (JS-konstansok, TS-típusok, SQL, a minta lánc SQL-je, az ALTER-rel pótolható oszlopok listája) és próba (séma-ellenőrzés, naprakész-e).
  - `node dd_gen.mjs export [forras]`
  - `node dd_gen.mjs`
  - `node dd_gen.mjs proba`
- `kuld.mjs` – Üzenet vagy ötlet küldése parancssorból az élő oldalra; belépési adat a .env-ből.
  - `node kuld.mjs uzenet "Az uzenet szovege"`
  - `node kuld.mjs otlet "Az otlet cime" "Reszletek (nem kotelezo)"`
- `mentes.mjs` – Mentés és verzió: verziószám (data/verzio.json), TERKEP.md generálása, commit, git-cimke (v…) és teljes zip az output/ mappába (a Műhely double.json-jával).
  - `node mentes.mjs [patch|minor|major] "mit tartalmaz"   - uj verzio: terkep, commit, cimke, zip az output/ mappaba`
  - `node mentes.mjs terkep                                 - csak a TERKEP.md ujrageneralasa (nincs commit)`
- `token_elszamolas.mjs` – Claude tokenjei és lépései terv és fejlesztés szerint, az elejétől: a gép munkamenet-naplóiból a data/token_fazisok.json szakaszai szerint számol, a data/token_elszamolas.json-ba ír.
