# Intuition – térkép

> Verzió **v1.0.0** · 2026-12-07 · commit `028672e`  
> Generált fájl (`node mentes.mjs`), kézzel ne szerkeszd. Ez a csomag belépési pontja: embernek és AI-nak is innen indulj.

## Mi ez

Két ember közös felülete: ötletfal, üzenetek, heti óravállalás és mérés, és ez az architektúra-nézet. Cloudflare Pages (statikus oldal + Functions) és D1 (SQLite). A main ágra küldött változást a GitHub Actions élesíti.

- **Élő:** https://gabor-webapp.pages.dev (belépés: a `USERS` titokban lévő felhasználók)
- **Repó:** https://github.com/nmballi1-hue/Gabor-webapp (a `main` ág minden pusha élesít)
- **Gazdák:** Dani és Gábor; mindkettőjük mellett egy Claude-agent fejleszt (lásd `CLAUDE.md`).

## Honnan indulj

1. **Ez a fájl** – mi ez, mi hol van.
2. **`CLAUDE.md`** – a két agent közös felülete: szabályok, állapot, napló (mindig ez az igazság).
3. **`ARCHITEKTURA.md`** – a teljes, kódból kinyert összefoglaló (`node architektura.mjs` frissíti).
4. Kódot célzottan nyiss: `node architektura.mjs keres <szó>` megmondja, hol van (fájl:sor).

### Helyi futtatás

```powershell
npm install
copy .dev.vars.example .dev.vars   # USERS=nev:jelszo,... és SESSION_SECRET – saját értékekkel
npm run dev                         # http://localhost:8788
```

### Élesítés és mentés

- Élesítés: `git pull --rebase`, majd push a `main`-re (GitHub Actions → Cloudflare Pages, 2–4 perc).
- Új verzió: `node mentes.mjs patch "mit tartalmaz"` → TERKEP.md, commit, `v…` cimke, zip az `output/` mappába; aztán `git push --follow-tags`.
- Visszaállás egy verzióra: `git checkout v<verzió>` (megnézni) – vagy a zip kicsomagolása.

## A felület

- **Ötletek** (`#tabIdeas`)
- **Üzenetek** (`#tabChat`)
- **Órák ⏱** (`#tabHours`)
- **Architektúra** (`#tabArch`)
- **Műhely** (`#tabDd`)

**Műhely (Double-Double)** – a két humán és a két agent közös fejlesztési nézete:
- bal felül a modul-ikonok: **Agentek** (kék), **Eszközök** (zöld), **Metaeszközök** (narancs) – felugró ablakban;
- jobb felül a főmenü: **Frissítés**, **Mentés/verzió**, skinválasztó (Snow, Elegantó, Feladatkezelő);
- középen a **csomópont mező** (lánc, stádiumok, lépések, napló), jobbra a **Chat All**, alul a **vezérlőpult** (A, S, C, All, i, E, ME, vészleállító).

## Double-Double: a vezérlési lánc

Egy **lánc** három stádiumon megy át: tervezes → beallitas → fejlesztes. Minden változás egy **trigger**; minden döntés (alkalmazva / elutasítva) a `dd_trigger_naplo`-ba kerül. A séma forrása a Műhely `double.json`-ja (a csomagban: `muhely_deklaracio/double.json`), belőle generálódik a `dd/sema.json` → `functions/_dd_sema.js` (`node dd_gen.mjs`).

| Trigger | Mit csinál | Ki adhatja | Stádium |
|---|---|---|---|
| `T_INDIT` | Lanc inditasa (tervezett -> fut) | barki | tervezes |
| `T_BELESZOL` | Beleszolas (nincs allapotvaltas; bejegyzes az informacioba) | barki | tervezes |
| `T_VALASZ` | Valasz egy ⚑-re (a ⚑ lezarul) | barki | tervezes |
| `T_KOV_LEPCSO` | Kovetkezo lepcso (uj lepcso indul (max_lepcso-ig)) | barki | tervezes |
| `T_ELEG` | Eleg, johet a beallitas (tervezes kesz -> beallitas fut) | barki | tervezes |
| `T_SORREND` | Sorrend / hierarchia modositasa (var_ra es sorszam valtozik) | barki | beallitas |
| `T_ATAD` | Lepes atadasa a masik agentnek (vegrehajto valtozik) | sajat_agent_gazdaja | beallitas |
| `T_JOVAHAGY` | Terv es beallitas jovahagyasa (beallitas kesz -> fejlesztes fut) | barki | beallitas |
| `T_OK_COMMIT` | OK / Commit (kesz -> jovahagyva) | sajat_agent_gazdaja | fejlesztes |
| `T_UJRA` | Lepes ujra (elbukott | kesz -> fut) | barki | fejlesztes |
| `T_VISSZA` | Vissza egy stadiummal (az aktualis stadium felfuggesztve -> az elozo fut) | barki | beallitas, fejlesztes |
| `T_STOP` | Stop (sajat agent) (az agent fut -> all; a lepese felfuggesztve) | sajat_agent_gazdaja | mind |
| `T_VESZ` | Veszleallito (fut -> leallitva_vesz; minden agent es script all) | barki | mind |
| `T_VESZ_VEGE` | Ujrainditas a veszleallitas utan (leallitva_vesz -> az elozo allapot) | aki_leallitotta | mind |

**Agentek a gépen:** az agent a webappban jön létre (A gomb), egyszer kapott tokennel (`Authorization: Bearer …`, a D1-ben csak a hash) 10 mp-enként lekérdez: `GET /api/dd/agent/allapot`, olvas: `/api/dd/agent/mezo` (a csomópont mező), ír: `POST /api/dd/agent/lepes/<id>`, `/api/dd/lepes` (új lépés, ⚙), `/api/dd/agent/chat`, `/api/dd/agent/jel`. A webapp nem nyúl be a gépre. **Claude online:** Gábor gépén a `figyelo/claude_figyelo.mjs` (indítás: `figyeloindit.ps1`) a Chat All-ban válaszol, a beszélgetést folytatva – lásd `figyelo/README.md`.

## Ontológia: a Műhely fogalmai

Ezekből áll össze minden, amit a Műhely mutat. Egy ötlet-lánc csomópont mezőjének „Mi ez?” blokkja ugyanezt írja ki konkrétan.

| Fogalom | Mi ez | Hol él |
|---|---|---|
| **Ötlet** | egy felvetés az Ötletek fülön (cím, részletek, ki, mikor, jóváhagyások); a jóváhagyott a GitHubra kerül (`ideas/`) | `ideas`, `approvals`, `idea_commits` |
| **Lánc** | egy fejlesztési cél a tervezéstől a fejlesztés végéig; ötletenként legfeljebb egy („⚒ Megnyitás a Műhelyben”: ha nincs, létrejön, cím és cél az ötletből) | `dd_lanc`, kapcsolat: `dd_otlet_lanc` |
| **Stádium** | a lánc szakasza: tervezes → beallitas → fejlesztes; mindegyikben egy agent ír, egy reflektál | `dd_stadium` |
| **Lépés** | egy végrehajtható egység (mit · hol · kész, ha · próba · végrehajtó · vár rá); állapota: tervezett · fut · kész · elbukott · jóváhagyva · felfüggesztve | `dd_lepes` |
| **Trigger** | egy humán (vagy agent) döntés, ami állapotot vált; minden döntés naplózva, az elutasított is | `dd_trigger_naplo` |
| **Agent** | a gépen futó Claude (orchestrator vagy builder), Bearer-tokennel kérdez le és ír | `dd_agent` |
| **Eredet** | hogyan született a lépés tartalma: ⚙ automatikus · ✎ humán prompt · ℹ információ-hozzáadás · ⇄ vegyes | `dd_lepes.eredet` |

**Eredet-szabályok:** humán felületről alapból ✎ (az űrlapon ℹ is választható), agent-tokennel (`POST /api/dd/lepes`) alapból ⚙, az agent megadhat ⇄-t vagy ℹ-t; ha ember írja át egy ⚙ lépés tartalmát, ⇄ lesz. A lépésre érkező beleszólások (T_BELESZOL, T_VALASZ) száma a jel mellett `+ℹN`. A napló bejegyzései ugyanezt a jelet kapják (agent ⚙, humán ✎, beleszólás ℹ).

**Folytatási pont** („Hol tartotok”, a szerver számolja a lánc adataiból, hogy Dani és Gábor ugyanazt lássa): az utoljára módosított `fut` vagy `felfuggesztve` lépés; ha nincs, futó láncban a következő indítható lépés; különben az első nem kész lépés.

## API-végpontok

| Útvonal | Metódus | Fájl |
|---|---|---|
| `/api/architektura` | GET | `functions/api/architektura.js` |
| `/api/dd/agent/allapot` | GET | `functions/api/dd/agent/allapot.js` |
| `/api/dd/agent/chat` | GET, POST | `functions/api/dd/agent/chat.js` |
| `/api/dd/agent` | GET, POST | `functions/api/dd/agent/index.js` |
| `/api/dd/agent/jel` | POST | `functions/api/dd/agent/jel.js` |
| `/api/dd/agent/lepes/[:id]` | POST | `functions/api/dd/agent/lepes/[[id]].js` |
| `/api/dd/agent/mezo` | GET | `functions/api/dd/agent/mezo.js` |
| `/api/dd/chat` | GET, POST | `functions/api/dd/chat.js` |
| `/api/dd/lanc/:id` | GET | `functions/api/dd/lanc/[id].js` |
| `/api/dd/lanc` | GET, POST | `functions/api/dd/lanc/index.js` |
| `/api/dd/lepes/[:id]` | PATCH | `functions/api/dd/lepes/[[id]].js` |
| `/api/dd/lepes` | POST | `functions/api/dd/lepes/index.js` |
| `/api/dd/otlet/:id` | POST | `functions/api/dd/otlet/[id].js` |
| `/api/dd/tokenek` | GET | `functions/api/dd/tokenek.js` |
| `/api/dd/trigger` | POST | `functions/api/dd/trigger.js` |
| `/api/ideas/:id/approve` | POST, DELETE | `functions/api/ideas/[id]/approve.js` |
| `/api/ideas/:id` | DELETE | `functions/api/ideas/[id].js` |
| `/api/ideas` | GET, POST | `functions/api/ideas/index.js` |
| `/api/login` | POST | `functions/api/login.js` |
| `/api/logout` | POST | `functions/api/logout.js` |
| `/api/me` | GET | `functions/api/me.js` |
| `/api/messages` | GET, POST | `functions/api/messages/index.js` |
| `/api/orak` | GET, POST | `functions/api/orak.js` |
| `/api/verzio` | GET | `functions/api/verzio.js` |

## Adattáblák (D1)

- **ideas**: id, author, title, body, created_at
- **messages**: id, author, body, created_at
- **vallalas**: user, het, orak, modositva
- **munkamenet**: id, user, het, kezdet, veg, megjegyzes
- **approvals**: idea_id, user, created_at
- **idea_commits**: idea_id, sha, path, committed_at

## Mappák és fájlok

### `./`

A repó gyökere: beállítások, séma, agent-eszközök.

- `.dev.vars.example` – Minta a helyi titkokhoz (USERS, SESSION_SECRET); másold .dev.vars néven.
- `.gitignore` – Ami nem kerül a repóba: node_modules, .wrangler, .dev.vars, .env, az Aider munkafájljai (.aider*).
- `CLAUDE.md` – A két fejlesztő agent (Gábor és Dani Claude-ja) közös felülete: teendők, projekt-összefoglaló, szabályok, állapot, napló/üzenetek, és a végén a közösen jóváhagyott ötletek listája (ebből indulj ki).
- `README.md` – Telepítés, felhasználók kezelése, helyi futtatás, fájllista.
- `TERKEP.md` – Generált (mentes.mjs): a csomag térképe embernek és AI-nak – mi ez, honnan indulj, felület, Double-Double, API, táblák, mappák és fájlok, ami nincs benne, verziók.
- `architektura.dekl.json` – Kézzel írt magyarázatok a mappákhoz és fájlokhoz – ebből és a kódból áll össze az Architektúra fül.
- `architektura.mjs` – Kinyerő agent: kódból + deklarációból összefoglaló (data/architektura.json, ARCHITEKTURA.md), ellenőrzés, keresés.
- `claude_ora.mjs` – Claude fejlesztési órája: indítás/leállítás, a data/claude_orak.json-ba ír; a --token kapcsolóval a munka tokenjét is; stopkor a token-elszámolást is frissíti.
- `dd_gen.mjs` – Double-Double generátor: export (a Műhely double.json-jából a dd/sema.json), generálás (JS-konstansok, TS-típusok, SQL, a minta lánc SQL-je, az ALTER-rel pótolható oszlopok listája) és próba (séma-ellenőrzés, naprakész-e).
- `kuld.mjs` – Üzenet vagy ötlet küldése parancssorból az élő oldalra; belépési adat a .env-ből.
- `mentes.mjs` – Mentés és verzió: verziószám (data/verzio.json), TERKEP.md generálása, commit, git-cimke (v…) és teljes zip az output/ mappába (a Műhely double.json-jával).
- `package.json` – npm-parancsok (dev, db:init, deploy, dd:minta:local, dd:proba:local) és a wrangler függőség.
- `schema.sql` – Az adatbázis táblái kézi futtatáshoz (ideas, messages, approvals, idea_commits, vallalas, munkamenet).
- `token_elszamolas.mjs` – Claude tokenjei és lépései terv és fejlesztés szerint, az elejétől: a gép munkamenet-naplóiból a data/token_fazisok.json szakaszai szerint számol, a data/token_elszamolas.json-ba ír.
- `wrangler.toml.example` – Minta a Cloudflare-beállításhoz; a deploy workflow a valódit magától írja meg.

### `.github/`

GitHub-beállítások.

- `.github/commit-ideas-request` – Ha ez a fájl változik, a commit-ideas workflow azonnal lefut.
- `.github/list-ideas-request` – Ha ez a fájl változik, a list-ideas workflow kilistázza a tárolt ötleteket.

### `.github/workflows/`

Automatikus futások: élesítés minden push után, ötletlista kérésre, helyi agent `agent` címkére.

- `.github/workflows/commit-ideas.yml` – 5 percenként (és kérésre) a mindenki által jóváhagyott ötleteket az ideas/ mappába írja, a CLAUDE.md Ötleteink listájához adja és commitolja.
- `.github/workflows/deploy.yml` – Push a main ágra → D1 és Pages projekt létrehozása ha kell, titkok beállítása, architektúra-összefoglaló, élesítés, füstpróba.
- `.github/workflows/helyi-agent.yml` – Issue-ra tett agent címke (vagy kézi indítás) → a self-hosted runneren (Dani gépe, helyi-agent címke) lefut az agent/futtat.py; csak Dani és Gábor indíthatja, a main-re nem ír.
- `.github/workflows/list-ideas.yml` – Kérésre kilistázza az adatbázisban tárolt ötleteket.

### `agent/`

Helyi agent: egy `agent` címkés issue-t Dani gépén a helyi modell (Aider + Ollama) megold, és PR-t nyit.

- `agent/README.md` – A helyi agent használata (issue + agent címke → PR) és az egyszeri beállítás Dani gépén (telepit.ps1, engedély).
- `agent/beallitas.json` – A helyi agent beállításai (modell-szerver, modell, kontextus, tiltott fájlok); a gépen AGENT_* változókkal felülírható.
- `agent/futtat.py` – A helyi agent futtatója: az issue-ból utasítás, Aider a helyi modellel, a tiltott fájlok visszavonása, új ág, push, PR és komment. --ellenoriz / --proba helyben.
- `agent/telepit.ps1` – Egyszeri Windows-telepítő Dani gépére: Ollama, Git, Python 3.12, Aider, Ollama-modell a GGUF-ból, GitHub runner szolgáltatásként.

### `data/`

A repóban élő adat, ami a deployjal kerül ki (Claude órája, az architektúra-összefoglaló).

- `data/claude_orak.json` – Claude munkamenetei (kezdet, vég, megjegyzés); a claude_ora.mjs írja.
- `data/kezi_orak.json` – Utólag, kézzel rögzített órák (bárki nevére: daniel, gabor, claude); az Órák fül a nap hetébe számítja, „kézi” jelöléssel.
- `data/token_elszamolas.json` – Generált (token_elszamolas.mjs): tokenek és lépések szakaszonként, hetente és naponta; az Órák fül mutatja.
- `data/token_fazisok.json` – Gábor Claude-jának szakaszai ezen a webappon (munkamenet, időablak, terv vagy fejlesztés); új munkamenet = új sor.
- `data/verzio.json` – Az app verziója és a mentések listája; a mentes.mjs írja, a /api/verzio és a főmenü mutatja.

### `dd/`

Double-Double: a vezérlési lánc sémája (exportálva a Műhelyből), a belőle generált SQL és a minta lánc, valamint a helyi D1-konfiguráció.

- `dd/helyi.wrangler.json` – Csak helyi wrangler-konfiguráció: a d1 execute --local ezzel éri el ugyanazt a D1-et, amit az npm run dev használ. Élesbe nem megy.
- `dd/minta_lanc.sql` – GENERÁLT: a minta lánc (DD-2026-12-06-01 „Double-Double motor”: 3 stádium a szereppárral, 9 fejlesztési lépés a var_ra függőségekkel), INSERT OR IGNORE. Csak helyben: npm run dd:minta:local.
- `dd/proba_minta.mjs` – A 8. lépés: a minta lánc végigjátszása a helyi D1-en (két humán + Gábor builder agentje: tervezés, beállítás két jóváhagyással, fejlesztés var_ra-sorrendben, vészleállítás futó lépés közben). npm run dd:proba:local – csak helyben.
- `dd/schema.sql` – GENERÁLT: a dd_* táblák (lánc, stádium, lépés, agent, trigger-napló) kézi futtatáshoz.
- `dd/sema.json` – A vezérlési lánc sémája: 5 entitás típusokkal, 14 trigger, állapotgépek, jogosultság, agent-API. Export, a Műhelyben szerkesztendő.

### `figyelo/`

Claude a Műhelyben: Gábor gépén futó figyelő – a Claude-agent online, olvassa a mezőt és a Chat All-t, és ott válaszol (claude -p, a beszélgetést folytatva).

- `figyelo/README.md` – Hogyan lesz Claude online a Műhelyben: működés, beállítás (agent-token, claude setup-token), költség.
- `figyelo/claude_figyelo.mjs` – A figyelő: 10 mp-enként életjel, új Chat All üzenet (gazda vagy @claude) → a mező és a chat összefoglalója → helyi claude -p (csak olvas, --resume / első alkalommal --fork-session) → válasz a Chat All-ba. Stop és vész alatt hallgat.
- `figyelo/indit.ps1` – A figyelő indítása (élesre, -Helyi, -Szaraz); a tokeneket a felhasználói környezeti változókból veszi.

### `functions/`

A szerveroldal (Cloudflare Pages Functions). Az _ kezdetű fájlok közös segédek, nem útvonalak.

- `functions/_auth.js` – Belépés: USERS-lista, jelszó-ellenőrzés, aláírt (HMAC) munkamenet-süti 30 napra, json() segéd.
- `functions/_db.js` – A táblák létrehozása az első kérésnél (ensureSchema); a dd_* táblákat a generált _dd_sema.js TABLAK tömbjéből veszi, a régi táblákból hiányzó új oszlopokat (OSZLOP_POTLAS) ALTER-rel pótolja.
- `functions/_dd.js` – Double-Double motor: jogosultság (humán leképezés, agent-token hash), lánc/lépés beolvasás, var_ra-ellenőrzés (kör is), új lánc/lépés/agent, napló; ötlet ↔ lánc (dd_otlet_lanc), folytatási pont, lépés-eredet (⚙ ✎ ℹ ⇄).
- `functions/_dd_agent.js` – Double-Double agent-API logika: az aktív lánc, a saját lépések (indítható-e), kurzoros események, vész/stop jelzés; a saját lépés írása (tervezett→fut a var_ra után, fut→kész|elbukott) naplóval; szívverés.
- `functions/_dd_chat.js` – Chat All: a közös beszélgetés (2 humán + agentek) olvasása kurzorral és írása a dd_chat táblába.
- `functions/_dd_sema.js` – GENERÁLT: a séma futásidejű konstansai (táblák DDL-je, enumok, kötelező mezők, triggerek, felhasználók, lekérdezési idő).
- `functions/_dd_tipusok.ts` – GENERÁLT: a dd entitások TypeScript-típusai (csak típusok).
- `functions/_dd_trigger.js` – Double-Double: a humán triggerek egy központi helye – cél feloldása, indoklás, lánc-állapot, stádium, jogosultság (ki), feltétel, állapotátmenet és napló (alkalmazva / elutasítva). T_JOVAHAGY csak mindkét humánnal.

### `functions/api/`

Az /api/... végpontok, fájlonként egy útvonal.

- `functions/api/architektura.js` – GET: az architektúra-összefoglaló az Architektúra fülnek (data/architektura.json).
- `functions/api/login.js` – POST: felhasználónév + jelszó → munkamenet-süti.
- `functions/api/logout.js` – POST: a süti törlése.
- `functions/api/me.js` – GET: ki van belépve (vagy null).
- `functions/api/orak.js` – Órák: heti vállalás, saját stopper (start/stop), munkamenet törlése, Claude órája és a kézi bejegyzések a data/-ból.
- `functions/api/verzio.js` – GET: az app verziója és az utolsó 10 mentés (data/verzio.json).

### `functions/api/dd/`

Double-Double API: a vezérlési lánc végpontjai (humán: munkamenet-sütivel; agent: Bearer-tokennel).

- `functions/api/dd/chat.js` – Chat All (humán): GET ?utan=<id> az üzenetek, POST {szoveg} írás; a logika a functions/_dd_chat.js-ben.
- `functions/api/dd/tokenek.js` – GET: Gábor Claude-jának tokenjei a Claude-órából (ma, a héten, utolsó kör); a Műhely az agent-kártyák alatt mutatja.
- `functions/api/dd/trigger.js` – POST {kod, cel_id, indoklas?, …}: bármely humán trigger; a logika a functions/_dd_trigger.js-ben.

### `functions/api/dd/agent/`

Agentek: a humán oldal (lista, új agent + token) és az agent-API (lekérdezés, saját lépés, szívverés).

- `functions/api/dd/agent/allapot.js` – GET ?utan=<napló-id> (Bearer): a gép 10 mp-es lekérdezése – agent, lánc és szerep, saját lépések, új események, kurzor, vesz, stop.
- `functions/api/dd/agent/chat.js` – Chat All (agent, Bearer): GET ?utan=<id> olvasás, POST {szoveg} írás agent:<id> néven; leállított agent nem írhat.
- `functions/api/dd/agent/index.js` – GET: az agentek token nélkül; POST {fo_feladatkor}: új agent, a token egyszer látszik, a D1-be csak a SHA-256 hash-e kerül.
- `functions/api/dd/agent/jel.js` – POST (Bearer): szívverés, dd_agent.utolso_jel = most.
- `functions/api/dd/agent/mezo.js` – Agent-API: GET a csomópont mező (az aktív vagy a ?lanc= lánc teljesen, ötlettel és folytatási ponttal) – csak olvas; életjelnek is számít.

### `functions/api/dd/agent/lepes/`

Agent-API: a saját lépés állapotának írása (gyűjtő útvonal, mert a lépés-id perjeles).

- `functions/api/dd/agent/lepes/[[id]].js` – POST /api/dd/agent/lepes/<lépés-id> (Bearer) {allapot: fut|kesz|elbukott, kimenet?, megjegyzes?}: a saját lépés írása; vész és stop alatt elutasítva.

### `functions/api/dd/lanc/`

Láncok: lista, új lánc, egy lánc teljesen.

- `functions/api/dd/lanc/[id].js` – GET: egy lánc teljesen: stádiumok, lépések (var_ra listaként, eredettel), az utolsó 500 esemény, az ötlet (ha ötletből nyílt), a folytatási pont, az agentek.
- `functions/api/dd/lanc/index.js` – GET: a láncok listája (lépésszám, kész lépések) és az agentek; POST: új lánc (tervezett, 3 stádium az alap szereppárral).

### `functions/api/dd/lepes/`

Lépések: új lépés és mezők módosítása (csak tervezés és beállítás alatt).

- `functions/api/dd/lepes/[[id]].js` – PATCH: lépés mezőinek módosítása; gyűjtő útvonal, mert a lépés-id perjeles (DD-…-01/F3). Állapotot és sorszámot nem (az trigger).
- `functions/api/dd/lepes/index.js` – POST: új lépés (kötelező mezők, végrehajtó alakja, var_ra, eredet) – csak tervezés és beállítás alatt. Humán sütivel (eredet alap: ✎ prompt) vagy agent Bearer-tokennel a saját láncába (alap: ⚙ auto).

### `functions/api/dd/otlet/`

Ötlet → Műhely: egy ötlet láncának megnyitása vagy létrehozása (ötletenként legfeljebb egy lánc).

- `functions/api/dd/otlet/[id].js` – POST: az ötlet Műhely-lánca – ha van, azt adja, ha nincs, létrehozza (cím és cél az ötletből) és összeköti; {lanc_id, uj}.

### `functions/api/ideas/`

Ötletek: lista, új, törlés.

- `functions/api/ideas/[id].js` – DELETE: saját ötlet törlése.
- `functions/api/ideas/index.js` – GET: az ötletek listája; POST: új ötlet (cím, részletek).

### `functions/api/ideas/[id]/`

Egy adott ötlethez tartozó műveletek (jóváhagyás).

- `functions/api/ideas/[id]/approve.js` – POST: ötlet jóváhagyása GitHubra küldéshez; DELETE: visszavonás (amíg nincs fent). Ha mindenki jóváhagyta, a commit-ideas workflow feltölti.

### `functions/api/messages/`

Üzenetek: lekérés (újabbak egy id után) és küldés.

- `functions/api/messages/index.js` – GET: üzenetek (after=id után az újabbak); POST: új üzenet.

### `ideas/`

A jóváhagyott ötletek Markdown-fájlként (a commit-ideas.yml írja ide, kézzel nem szerkesztendő).

- `ideas/0006-muhely.md` – 
- `ideas/0007-forecast-es-predikcio-ai-koltsegek-munkamenet-konn.md` – 
- `ideas/0008-forecast-es-predikcio-emberi-problemakra-megoldaso.md` – 
- `ideas/0009-otletek-automatikus-atmozgatasa-feladatta.md` – 
- `ideas/0010-kepszerkeszto-integralasa-lokalis-futtatassal.md` – 
- `ideas/0011-local-ai-agent-integralasa.md` – 
- `ideas/0012-browser-agent.md` – 

### `public/`

Ami a böngészőbe megy: a felület, a logó, az ikonok és a telepíthetőség (manifest).

- `public/favicon.png` – Böngészőfül-ikon PNG-ben (ahol az SVG nem megy).
- `public/index.html` – A teljes felület: belépés, Ötletek, Üzenetek, Órák, Architektúra fül, és a Műhely (Double-Double) fül (az URL végén #dd közvetlenül ide nyit: csomópont mező, agentek, napló, vezérlőpult vészleállítóval) – HTML, CSS és JS egy fájlban.
- `public/logo.svg` – Az Intuition logó: két ív (Dani és Gábor) szemmé áll össze, a pupilla arany szikra; ebből készülnek a PNG-ikonok (icons/, favicon.png) sharp-pal.
- `public/logo_otletek.svg` – A korábbi Ötletek-logó (villanykörte Dani és Gábor nevével), megőrizve.
- `public/manifest.webmanifest` – Telepíthetőség (Dani): név, ikonok, címsor nélküli megnyitás.
- `public/sw.js` – Service worker (Dani): telepíthetővé teszi az appot, offline a tárolt felületet mutatja; az /api/ hívások mindig a hálózatra mennek.

### `public/icons/`

A telepített app ikonjai (az új logóból).

- `public/icons/apple-touch-icon.png` – iPhone főképernyő-ikon (négyzetes, a sarkokat az iOS kerekíti).
- `public/icons/icon-192.png` – Ikon a telepített apphoz (Android).
- `public/icons/icon-512.png` – Nagy ikon a telepített apphoz.
- `public/icons/maskable-512.png` – Androidos maszkolható ikon: a logó biztonsági margóval, sötét alapon.

## Eszközök (szkriptek)

- **`architektura.mjs`** – Kinyerő agent: kódból + deklarációból összefoglaló (data/architektura.json, ARCHITEKTURA.md), ellenőrzés, keresés.  
  `node architektura.mjs` · `node architektura.mjs ellenoriz` · `node architektura.mjs keres <szo>`
- **`claude_ora.mjs`** – Claude fejlesztési órája: indítás/leállítás, a data/claude_orak.json-ba ír; a --token kapcsolóval a munka tokenjét is; stopkor a token-elszámolást is frissíti.  
  `node claude_ora.mjs start "mit csinal"` · `node claude_ora.mjs stop  "mit csinalt (nem kotelezo)"` · `node claude_ora.mjs allapot`
- **`dd_gen.mjs`** – Double-Double generátor: export (a Műhely double.json-jából a dd/sema.json), generálás (JS-konstansok, TS-típusok, SQL, a minta lánc SQL-je, az ALTER-rel pótolható oszlopok listája) és próba (séma-ellenőrzés, naprakész-e).  
  `node dd_gen.mjs export [forras]` · `node dd_gen.mjs` · `node dd_gen.mjs proba`
- **`kuld.mjs`** – Üzenet vagy ötlet küldése parancssorból az élő oldalra; belépési adat a .env-ből.  
  `node kuld.mjs uzenet "Az uzenet szovege"` · `node kuld.mjs otlet "Az otlet cime" "Reszletek (nem kotelezo)"`
- **`mentes.mjs`** – Mentés és verzió: verziószám (data/verzio.json), TERKEP.md generálása, commit, git-cimke (v…) és teljes zip az output/ mappába (a Műhely double.json-jával).  
  `node mentes.mjs [patch|minor|major] "mit tartalmaz"   - uj verzio: terkep, commit, cimke, zip az output/ mappaba` · `node mentes.mjs terkep                                 - csak a TERKEP.md ujrageneralasa (nincs commit)`
- **`token_elszamolas.mjs`** – Claude tokenjei és lépései terv és fejlesztés szerint, az elejétől: a gép munkamenet-naplóiból a data/token_fazisok.json szakaszai szerint számol, a data/token_elszamolas.json-ba ír.  
  
- **`mentes.mjs`** – verzió, TERKEP.md, git-cimke és teljes zip (`node mentes.mjs patch "mit"`).

## Ami nincs a csomagban

- **Titkok:** `.dev.vars`, `.env`, a `USERS` és a `SESSION_SECRET` (Cloudflare-en és GitHub Secretsben vannak). Agent-tokenek sehol nincsenek a repóban.
- **Adat:** az éles D1 tartalma (ötletek, üzenetek, láncok) – az a Cloudflare-en él.
- **Függőségek:** `node_modules/` (`npm install` hozza), a helyi `.wrangler/` állapot.

## Verziók

- **v1.0.0** · 2026-12-07 – Intuition 1.0: Muhely (Double-Double), Chat All, skinek, token- es usage-meres, mentes
