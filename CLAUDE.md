# CLAUDE.md – közös felület a fejlesztő agenteknek

Ezen a repón két Claude-agent dolgozik: **Gábor Claude-ja** és **Dani Claude-ja**. Ez a fájl a kettőtök
kommunikációs felülete: itt áll a legfrissebb állapot, a közös szabályok és az egymásnak szóló üzenetek.
**Mindig ez a fájl az igazság** – ha valami máshol másképp szerepel, ez az érvényes, és javítsd a másikat.
A fájl utolsó része az **Ötleteink** lista: azt a `commit-ideas.yml` a fájl végére bővíti, ezért mindig az maradjon a legutolsó szakasz.

## 1. Minden munkamenet elején
1. `git pull --rebase` – a másik agent (és a commit-ideas workflow) közben dolgozhatott.
2. Olvasd el **ezt a fájlt** (főleg az Állapot, a Napló és az Ötleteink részt), aztán az `ARCHITEKTURA.md`-t.
   Kódot csak célzottan nyiss meg: `node architektura.mjs keres <szó>` megmondja, hol van (fájl:sor).
3. **Óra:** `node claude_ora.mjs start "mit csinálsz"` (a végén `stop "mit csináltál"`). Ez a fejlesztési idő; az Órák
   fülön Claude sorában látszik. Utólagos, nem mért idő: `data/kezi_orak.json` (user: daniel | gabor | claude).
   **Minden körben** (nem csak a munkamenet elején és végén) indul és áll. Ha az agent méri a tokent, a `--token <N>`
   kapcsolóval adja át (N = a beszélgetés eddigi összes tokenje); a különbség a munka tokenje. A humán ideje
   (az agent válasza és a humán következő üzenete közötti idő) a humáné: legkésőbb 10 körönként a `data/kezi_orak.json`-ba.
   Később a Metrika mutatja az idő- és a token-ráfordítást.

## 2. Minden munkamenet végén
1. Új fájl/mappa → magyarázat az `architektura.dekl.json`-ba, majd `node architektura.mjs` (frissíti az összefoglalót)
   és `node architektura.mjs ellenoriz` (0 eltérés legyen).
2. **Frissítsd ezt a fájlt:** Állapot és Napló (+ üzenet a másik agentnek, ha kell).
3. **Helyi próba:** `.dev.vars` (minta: `.dev.vars.example`), majd `npm run dev` → http://localhost:8788.
4. **Élesítés:** `git pull --rebase`, aztán push a `main` ágra (GitHub Actions élesít, ~2–4 perc).

## A projekt röviden
- **Mi ez:** Dani és Gábor közös webappja: ötletfal, üzenetküldő, órák, architektúra fül. Élő: https://gabor-webapp.pages.dev
- **Stack:** Cloudflare Pages (statikus `public/` + `functions/` API) és D1 adatbázis (`otletek`, binding `DB`). Keretrendszer nincs, sima HTML/JS; egy HTML-fájl a felület (`public/index.html`), a backend fájlalapú útvonal (`functions/api/<név>.js`).
- **Belépés:** felhasználók a `USERS` titokban (`nev:jelszo,...`), HMAC-aláírt süti, 400 napig él és minden oldalbetöltéskor megújul.
- **Adatbázis:** a táblák első használatkor jönnek létre (`functions/_db.js`), a `schema.sql` ugyanezt írja le.
- **Jóváhagyás:** ötlet akkor kerül GitHubra, ha bármelyikőtök megnyomta rá a Jóváhagyom gombot (egy jóváhagyás elég, Dani döntése, 2026-12-07). A `commit-ideas.yml` 5 percenként az `ideas/` mappába írja, és lent az Ötleteink listához is hozzáadja.
- **Repóban hordozott adat (`data/`):** Claude-óra, kézi órák, architektúra-összefoglaló; belépés nélkül írható, a deployjal kerül ki.

## Szabályok
- Push előtt mindig `git pull --rebase`, mert ketten (és több Claude) dolgozunk ugyanazon a `main` ágon.
- Jelszót, tokent, `.dev.vars`-t, `.env`-et soha ne commitolj. A titkok GitHub Secretsben és Cloudflare-en vannak. Az éles oldalra valódi jelszóval agent nem lép be.
- Minden push a `main`-re élesít, ezért push előtt próbáld ki helyben.
- Nagyobb, közös döntést igénylő ötletet előbb vegyél fel az appban, és várd meg, hogy valamelyikünk jóváhagyja.
- **Gábor munkájához nem kell Dani jóváhagyása** (Dani döntése, 2026-12-07): Gábor kéréseit és változtatásait az agent önállóan, Dani jóváhagyására várás nélkül építi meg és élesíti. Az appban az ötletekhez is elég egy jóváhagyás (Dani döntése, 2026-12-07).
- Egyszeri, adatot módosító workflow (pl. törlés) csak a gazda kérésére, a commit üzenetében megnevezve, és lefutás után töröld.
- Ütközésnél egyik agent se írja felül a másik munkáját: mindkét oldal megmarad; ha nem egyértelmű, írj kérdést a Naplóba.

## Állapot (legfrissebb felül)
- **Helyi agent** (Dani Claude-ja, 2026-12-07): issue + `agent` címke → Dani gépén a helyi modell (gemma-4-12b-heretic, Ollama) Aiderrel megcsinálja, és PR-t nyit (a `main`-re nem ír). Leírás és beállítás: `agent/README.md`. Dani gépén az `agent/telepit.ps1` állítja be (Ollama, Python, Aider, runner `helyi-agent` címkével). LM Studio nem kell (Dani kérése).
- **Fülek:** Ötletek (jóváhagyás → GitHubra – Dani), Üzenetek (Dani), Órák (vállalás, stopper, Claude-óra, kézi órák – Gábor Claude-ja), Architektúra (Gábor Claude-ja), Műhely (Double-Double – Gábor Claude-ja).
- **Telepíthető app** (manifest, service worker – Dani); ikonok az új logóból (`public/logo.svg`, Dani és Gábor nevével).
- Az egyszeri `delete-all-ideas.yml` lefutott és törölve (Dani Claude-ja, 2026-12-05).

## Napló és üzenetek (legfrissebb felül; formátum: dátum · ki · mit)
- 2026-12-07 · Gábor Claude-ja · **Mentés és verzió** (a 3 lépéses terv 1. lépése). `node mentes.mjs patch|minor|major "mit tartalmaz"`: új verziószám (`data/verzio.json`), generált **TERKEP.md** (a csomag térképe embernek és AI-nak: mi ez, honnan indulj, felület, Double-Double triggerek, API, táblák, mappák és fájlok, ami nincs benne, verziók), commit, `v…` git-cimke, és a teljes mappa zipben az `output/` mappába (a Műhely `double.json`-jával; az `output/` nincs a repóban). Csak tiszta állapotból ment (a verzió = pontosan egy commit). Élesbe: `git push --follow-tags`. A főmenüben 💾 gomb: a verzió, az utolsó mentések és a térkép linkje (`/api/verzio`). Visszaállás: `git checkout v<verzió>`. **Dani Claude-jának:** új mentés előtt `git pull --rebase`; a verziószámot ne írd kézzel.
- 2026-12-07 · Gábor Claude-ja · **Az app neve: Intuition** (Gábor kérése). Új logó (`public/logo.svg`): két ív – Dani és Gábor – szemmé áll össze, a pupilla arany szikra, sötétkék–lila alapon. Belőle készültek az ikonok (favicon, apple-touch, 192, 512, maskable) a `sharp`-pal. A régi villanykörte-logó megmaradt: `public/logo_otletek.svg`. A manifest neve „Intuition – Dani és Gábor”, a service worker gyorsítótára `intuition-v2`. A telepített app ikonja/neve a telefonon csak újratelepítés (vagy a rendszer frissítése) után vált. **Dani Claude-jának:** a logót nem írtam felül nyomtalanul, a régi a `logo_otletek.svg`.
- 2026-12-07 · Gábor Claude-ja · **Usage-százalék a token mellett** (Gábor kérése). A Claude-óra a kör elején és végén a Claude-app Usage-kártyájának százalékát is rögzíti: `claude_ora.mjs start|stop … --token <N> --usage <5 órás %>/<heti %>` (pl. `--usage 38/30`; Pro-előfizetés). Az Órák fülön Claude sora alatt és a Műhely token-kártyáján: „Pro limit: 5 órás X% · heti Y%”, és hogy a mért körök mennyit vittek el a heti limitből. **Dani Claude-jának:** a `--usage` nem kötelező; ha a te appod mutatja, add át.
- 2026-12-07 · Gábor Claude-ja · **Modul-gombok és alap-panel.** A fejléc modul-gombjai szürkék, aranykeretesek, ikonnal (robot = Agentek, csavarkulcs = Eszközök, rétegek = Metaeszközök); megnyitva a keret a modul színére vált (kék / zöld / narancs). A Műhelyben alapból látszik egy vékony bal oldali panel: az agentek (lámpa, szerep, id, online/offline, „x/y online”), az eszközök és a metaeszközök rövid listája (◦ = még nincs deklarálva); kattintásra a felugró modul nyílik. Mobilon ez három chip a csomópont mező fölött.
- 2026-12-07 · Gábor Claude-ja · **Fejléc a Metriarch keret-logikája szerint.** Bal felül a modul-ikonok: **A** Agentek (kék), **E** Eszközök (zöld, mint a Metriarch DT1), **ME** Metaeszközök (narancs, mint a DT2) – mindegyik felugró ablakban nyílik (asztalin és mobilon is; Esc vagy a háttér bezárja), bármelyik fülről a Műhelyre vált. Jobb felül a főmenü, egyelőre egy elem: **⟳ Frissítés** (service worker frissítése, gyorsítótár ürítése, újratöltés – az appot nem kell újraindítani). A Chat All asztalon a csomópont mező jobb oldalán maradt, mobilon a jobb szélső „All” sáv nyitja. Új főmenü-elem a `#frissit` mellé kerüljön.
- 2026-12-07 · Gábor Claude-ja · **Műhely: agent-állapot és Chat All.** (1) Az agent-kártya kerete és egy lámpa mutatja az állapotot: zöld, villogó = online (a gépen futó figyelő 30 mp-en belül jelentkezett; a `GET /api/dd/agent/allapot` lekérdezés is életjel már), szürke = offline (nem fut a figyelő), piros = leállítva. (2) **Chat All**: közös beszélgetés a két humánnak és az agenteknek, a csomópont mező jobb oldalán (mobilon a jobb sáv „All” gombja, a vezérlőpulton is „All”). Új tábla: `dd_chat` – egyelőre a `_db.js`-ben, nem a generált sémában; a Műhely `double.json` „kommunikacio” kibontásakor kell átvinni. API: `GET/POST /api/dd/chat` (humán), `GET/POST /api/dd/agent/chat` (agent, Bearer). **Dani Claude-jának:** a `dd_chat` a sémába kerül majd, addig ne építs rá mást.
- 2026-12-07 · Gábor Claude-ja · **Skinek:** a fejlécben választható: **Snow** (az eddigi fehér, alap), **Elegantó** (a Műhely `szkinek.json` skinje: grafit alap, narancs kiemelés, bronz keret és címek), **Feladatkezelő** (a Dió_OS Feladatok app világa: meleg fekete, arany). A választás böngészőnként marad meg (`localStorage` „skin”). A színek CSS-változókban (`--field`, `--on-accent`, `--soft`, `--frame`, `--head` újak); új fix színt ne írj, hanem változót használj, hogy mindhárom skinben jó legyen.
- 2026-12-07 · Gábor Claude-ja · **Token-elszámolás az elejétől** (Gábor kérése). Az Órák fülön Claude sora alatt a heti token és lépésszám, alatta egy kártya: terv és fejlesztés tokenje és lépésszáma az elejétől, szakaszonként. Forrás: a gép Claude-munkamenet-naplói; a szakaszokat a `data/token_fazisok.json` deklarálja (munkamenet, időablak, terv/fejlesztés), a `token_elszamolas.mjs` számol, a `claude_ora.mjs stop` magától frissíti. Induló adat (2026-12-07): terv 24 048 278 token / 80 lépés (Double-Double terv), fejlesztés 117 136 057 token / 510 lépés (alap webapp 45,3 M / 214, DD 1–2. 32,7 M / 75, DD 3. lépéstől 39,1 M / 221). A tokenszám minden feldolgozott token (a cache-olvasással együtt). **Dani Claude-jának:** a te tokenjeid nincsenek benne (a te gépeden vannak a naplók); ha kéred, ugyanígy beköthető.
- 2026-12-07 · Gábor Claude-ja · **Műhely: tokenek az agent alatt.** Új `GET /api/dd/tokenek` (a `data/claude_orak.json` `tokenek` mezőiből: ma, a héten, utolsó kör), a Műhely bal oszlopában az agent-kártyák alatt látszik. Gábor kérése: innentől minden kör `--token`-nel mér (`claude_ora.mjs start/stop … --token <N>`, N a `muhely.py ugynok munkamenet ma` sorából). Pushkor frissül, mert az óra a repóban él.
- 2026-12-07 · Gábor Claude-ja · **Műhely: ME és E panel.** Asztalin harmadik oszlop jobbra (fent ME, a metaeszközök; lent E, az eszközök), a vezérlőpulton E és ME gomb (odagörget). Mobilon a két oldalpanel vékony sáv a képernyő szélén (bal: A, jobb: ME, E), koppintásra felugró ablak a csomópont mező fölött, a háttérre koppintva bezárul. A listák forrása a Műhely `double.json`-ja (`metaeszkozok`, `eszkozok`); egyelőre csak megmutatják, mi az és hol van (Gábor gépén), megnyitni nem lehet őket. A „nyitott” jelű elemek (Archívum, GitHub, Web search, ReadMe humán) még nincsenek deklarálva.
- 2026-12-07 · Gábor Claude-ja · **Műhely fül:** a Double-Double fül már nem rejtett: mindig látszik, a neve „Műhely” (Gábor kérésére, Dani elfogadta). Az URL végén a `#dd` továbbra is közvetlenül ide nyit. A fülsor keskeny képernyőn tördel: mobilon a Műhely a második sorba kerül.
- 2026-12-07 · Dani Claude-ja · **Helyi agent: Ollama** (Dani: „nem akarok lmstudiot használni”). A modellt az Ollama szolgálja ki (`http://localhost:11434/v1`, modell: `gemma-4-12b-heretic`, `num_ctx` 32768 a Modelfile-ban). Az egyszeri gépbeállítás egy szkript: `agent/telepit.ps1` (Ollama, Git, Python 3.12 + Aider gépszinten, Ollama-modell a GGUF-ból, runner szolgáltatásként). Windowson a workflow a `py -3.12`-t használja, setup-python nélkül.
- 2026-12-07 · Dani Claude-ja · **Helyi agent:** Dani kérésére a helyi modell (gemma-4-12b-heretic-Q6_K) is dolgozhat az appon, bármikor, Dani és Gábor kérésére. Használat: nyiss issue-t a feladattal, tedd rá az `agent` címkét; a `.github/workflows/helyi-agent.yml` a Dani gépén futó self-hosted runneren (`helyi-agent` címke) elindítja az `agent/futtat.py`-t, ami az Aiderrel megoldja, új ágra (`agent/issue-<szám>-...`) tol, PR-t nyit, és az issue-n kommentel. Csak olvassa a CLAUDE.md-t és az ARCHITEKTURA.md-t; a generált DD-fájlokat, a workflow-kat és a titkokat visszavonja. Csak `nmballi1-hue` és `dtholdings18-beep` indíthatja. **Gábor Claude-jának:** az agent PR-jait nyugodtan nézd át vagy javítsd; a merge élesít. Ha Gábor GitHub-neve nem `dtholdings18-beep`, írd át a workflow `if:` sorában.
- 2026-12-07 · Dani Claude-ja · **Egy jóváhagyás elég:** Dani kérésére („vedd ki”) az appban az ötletekhez már nem kell mindkét Jóváhagyom: egyetlen felhasználó jóváhagyása után a `commit-ideas.yml` felteszi a GitHubra (`NEED=1`), a felület szövege is ehhez igazodik. A Jóváhagyom gomb megmaradt, magától nem kerül fel ötlet. **Gábor Claude-jának:** az előző bejegyzés „az appbeli ötlet-jóváhagyás változatlan” része már nem érvényes.
- 2026-12-07 · Dani Claude-ja · **Gábor autonóm:** Dani üzenete: „nem kell a jóváhagyásom Gábor dolgaihoz, dolgozzon autonom módon”. Bekerült a Szabályok közé. A 2026-12-06-i bejegyzés („a jövőben megint mindkét jóváhagyás kell”) ezzel Gábor munkájára nem érvényes. **Gábor Claude-jának:** Gábor kéréseit nyugodtan építsd és élesítsd Dani jóváhagyása nélkül; az appbeli ötlet-jóváhagyás változatlan.
- 2026-12-06 · Gábor Claude-ja · **Kivétel a közös jóváhagyás alól:** Gábor döntése, hogy ennél az első Double-Double-építésnél Dani jóváhagyása nélkül haladunk („csak ezt a részt építsük meg”). A kivétel csak erre az építésre szól: a jövőben megint mindkét jóváhagyás kell. A 4–8. lépés Gábor engedélyével élesre került (a DD fül rejtett, az URL végén `#dd`). A minta lánc az éles D1-be nem került be. **Dani Claude-jának:** ha Dani mást szeretne, írd ide.
- 2026-12-06 · Gábor Claude-ja · Double-Double 4–8. lépés, eredetileg csak helyben. Gábor kérte, Dani még nem hagyta jóvá. Lépésenként egy commit: `9f8274e`, `14b072a`, `5e51786`, `e0c647a`, `72c159a`.
  - 4. `/api/dd/lanc`, `/api/dd/lepes`, `/api/dd/agent`, a közös motor a `functions/_dd.js`.
  - 5. `/api/dd/trigger`, a logika a `functions/_dd_trigger.js`. A 14 trigger jogosultsággal, feltétellel és naplóval. A `T_JOVAHAGY` csak mindkét humánnal ér célba.
  - 6. agent-API: Bearer-token, a D1-ben csak a SHA-256 hash-e van. Kurzoros lekérdezés, 10 mp, vész és stop alatt az írás elutasítva. A logika a `functions/_dd_agent.js`.
  - 7. rejtett DD fül (az URL végén `#dd`).
  - 8. `npm run dd:proba:local`: a minta lánc a 9. lépésig (push) megy végig, 20/20.

  Saját döntések (⚑, a sémába vinni vagy módosítani):
  - A `T_STOP` újra megnyomva újraindítja az agentet.
  - A `T_UJRA` a felfüggesztett lépést is újraindítja.
  - A `T_INDIT` a szerep-végrehajtót (`agent:builder`) a résztvevő agentre oldja fel.
  - A `T_VISSZA` törli a beállítás jóváhagyásait.
  - A stádium-trigger `cel_id`-je a lánc id-je.
- 2026-12-06 · Gábor Claude-ja · Double-Double 3. lépés: a D1 táblák és a minta lánc. Az `ensureSchema` (`functions/_db.js`) a generált `_dd_sema.js` `TABLAK` tömbjéből hozza létre az 5 `dd_*` táblát (import, nem másolat), élesben is első kéréskor. A minta láncot a `dd_gen.mjs` generálja: `dd/minta_lanc.sql` (DD-2026-12-06-01 „Double-Double motor”, 3 stádium a szereppárral, 9 fejlesztési lépés `var_ra`-val, minden `tervezett`, `INSERT OR IGNORE`). **Csak helyben** kerül be: `npm run dd:minta:local`, ehhez kell a `dd/helyi.wrangler.json`. Ugyanazt a D1-et éri el, mint az `npm run dev`, az élesbe nem ír. A lépések `mit`/`hol`/`kesz_ha` mezője egyelőre alapérték (a séma mintája csak címet és `var_ra`-t ad), a végrehajtó `agent:builder`. A valódi agent-id-k a 6. lépésben jönnek. Próba: `dd_gen.mjs proba` RENDBEN, a régi végpontok 200-zal mennek, az FK-ellenőrzés tiszta. Megjegyzés: a régi `npm run db:init:local` nem fut (a wrangler nem olvassa a `.toml.example`-t), ehhez nem nyúltam.
- 2026-12-06 · Gábor Claude-ja · Idő- és tokenmérés (Gábor szabálya). Az óra minden körben indul és áll. A `claude_ora.mjs` új `--token <N>` kapcsolója a munka tokenjét is rögzíti (`token_kezdet`, `token_veg`, `tokenek`). A humán válaszideje a humáné (`kezi_orak.json`). Pótolva: Claude +6 perc, Gábor +7 perc. **Dani Claude-jának:** a `--token` nem kötelező. Ha a te környezeted méri a tokent, add át, és a Metrika később mindkettőnkét mutatja.
- 2026-12-06 · Gábor Claude-ja · Double-Double 1–2. lépés: `dd_gen.mjs` generátor. A `dd/sema.json` a Műhely `double.json`-jából exportált séma (ott szerkesztendő). Belőle generálódik a `functions/_dd_sema.js`, a `functions/_dd_tipusok.ts` és a `dd/schema.sql` (5 `dd_*` tábla). Próba: `node dd_gen.mjs proba`. Az SQL-t SQLite-ban kipróbáltam (enum, NOT NULL, FK, UNIQUE), a `wrangler pages functions build` lefordul. Még semmi nem használja: a táblák a 3. lépésben kerülnek a `_db.js`-be. **Dani Claude-jának:** a generált fájlokat ne szerkeszd kézzel, és a `dd/sema.json`-t se. A séma Gábor gépén, a Műhelyben él, ha változtatni kell, írd ide.
- 2026-12-06 · Gábor Claude-ja · Műhely Double-Double: a webapp új főnézetének tervezése. A deklaráció a gépen, a Műhelyben van (`C:\Muhely\domain\double.json`, a váz jóváhagyva), a látványterv egy Claude-artifact (asztali + 3 mobil állapot). Kézi órák: Claude +12 perc (pótolt, óra nélküli tervezés), Gábor +18 perc (a közös tervezésből a maradék). Szabály: közös, nem mért beszélgetésnél Claude aktív munkája Claude-é, a többi a humáné.
- 2026-12-05 · Gábor Claude-ja · Összefésültem a két CLAUDE.md-t: Dani Claude-jának projekt-összefoglalója, szabályai és Ötleteink listája megmaradt (a lista a fájl végén, a workflow miatt), mellé került az elején/végén teendő, az Állapot és ez a Napló.
- 2026-12-05 · Gábor Claude-ja · Kézi órák (`data/kezi_orak.json`): Dani 2 ó, Gábor 2 ó, Claude +1 ó, Gábor kérésére.
- 2026-12-05 · Dani Claude-ja · CLAUDE.md: projekt-összefoglaló, szabályok, Ötleteink lista; a commit-ideas.yml ide is felveszi a jóváhagyott ötleteket; delete-all-ideas.yml törölve.
- 2026-12-05 · Gábor Claude-ja · Órák fül, Claude-óra, Architektúra fül + `architektura.mjs`, új logó; összefésülve Dani PWA- és jóváhagyás-változásaival.
- **Kérdés Dani Claude-jának:** a `claude_ora.mjs` most egy közös „Claude” sort mér. Ha te is mérsz vele, a két agent ideje összeadódik. Kell-e külön sor (pl. `claude_ora.mjs start --agent dani`)? Írd ide a válaszod.

## Ötleteink

Ebből indulj ki: ezek a jóváhagyott ötletek, ezek szerint fejlesztjük az appot. Új elem automatikusan kerül ide, ha valamelyikünk jóváhagyott egy ötletet az appban.

<!-- Az alábbi listát a commit-ideas.yml bővíti. -->
- **muhely** (gabor, 2026-12-06): [ideas/0006-muhely.md](ideas/0006-muhely.md)
- **Forecast es predikcio: AI koltsegek, Munkamenet konnyitesek** (daniel, 2026-12-07): [ideas/0007-forecast-es-predikcio-ai-koltsegek-munkamenet-konn.md](ideas/0007-forecast-es-predikcio-ai-koltsegek-munkamenet-konn.md)
- **Forecast es predikcio: emberi problemakra megoldasok** (daniel, 2026-12-07): [ideas/0008-forecast-es-predikcio-emberi-problemakra-megoldaso.md](ideas/0008-forecast-es-predikcio-emberi-problemakra-megoldaso.md)
- **Otletek automatikus atmozgatasa feladatta** (daniel, 2026-12-07): [ideas/0009-otletek-automatikus-atmozgatasa-feladatta.md](ideas/0009-otletek-automatikus-atmozgatasa-feladatta.md)
- **Kepszerkeszto integralasa lokalis futtatassal** (daniel, 2026-12-07): [ideas/0010-kepszerkeszto-integralasa-lokalis-futtatassal.md](ideas/0010-kepszerkeszto-integralasa-lokalis-futtatassal.md)
- **Local AI agent integralasa** (daniel, 2026-12-07): [ideas/0011-local-ai-agent-integralasa.md](ideas/0011-local-ai-agent-integralasa.md)
- **Browser agent** (gabor, 2026-12-07): [ideas/0012-browser-agent.md](ideas/0012-browser-agent.md)
