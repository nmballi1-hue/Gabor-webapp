# Claude a Műhelyben – a figyelő

Ezzel lesz Gábor Claude-ja **online** a Műhelyben: a lámpája zöld, olvassa a csomópont mezőt és a Chat All-t,
és ott válaszol. A beszélgetés folytatódik: a figyelő mindig ugyanazt a Claude-munkamenetet viszi tovább.

## Hogyan működik

```
Gábor gépe                                         webapp (Cloudflare)
figyelo/claude_figyelo.mjs  ── 10 mp-enként ──▶  GET  /api/dd/agent/allapot   (életjel: zöld lámpa)
   │                                              GET  /api/dd/agent/chat      (új üzenetek)
   │  új humán üzenet?                            GET  /api/dd/agent/mezo      (a csomópont mező: lánc, lépések, napló)
   ▼
claude -p --resume <munkamenet>   (a helyi Claude Code, csak olvas: Read, Grep, Glob)
   │
   └── a válasz ─────────────────────────────▶  POST /api/dd/agent/chat      (🤖 a Chat All-ban)
```

- **Kinek válaszol:** a gazdájának (Gábor) minden üzenetére, és annak, aki megszólítja (`@claude` vagy `@<agent-id>`).
  Agent üzenetére soha, hogy ne beszéljenek körbe. `DD_VALASZ=minden`: minden humán üzenetre.
- **Melyik beszélgetést folytatja:** alapból azt, amelyikben a figyelőt terveztük (`e0bbe7e5-…`). Az első válasznál
  **leágaztatja** (`--fork-session`), hogy az asztali Claude-dal ne ütközzön, utána a saját ágát viszi tovább
  (az id a `figyelo/.claude_figyelo.json`-ban, nincs a repóban). Más beszélgetés: `DD_CLAUDE_FOLYTAT=<id>`, friss: `DD_CLAUDE_FOLYTAT=uj`.
- **Mit nem csinál:** fájlt nem ír, parancsot nem futtat, nem commitol, nem pushol. Ha munka kell, lépést javasol, és
  azt Gábor az asztali Claude-ban indítja. Stop (S) vagy vészleállító alatt nem válaszol.
- **Ha hiba van** (pl. a claude nincs bejelentkezve), egyszer kiírja a chatbe: „⚠ Nem tudtam válaszolni: …”.

## Beállítás (egyszer, Gábor gépén)

1. **Agent a webappban.** Az éles Műhelyben az **A** gombbal hozz létre agentet (pl. `orchestrator`). A token **csak egyszer
   látszik**: másold ki, és tedd felhasználói környezeti változóba (PowerShell, a tokent te illeszted be):
   ```powershell
   [Environment]::SetEnvironmentVariable("DD_AGENT_TOKEN", "<ide a token>", "User")
   ```
2. **A Claude Code bejelentkezése a gépen.** Az asztali app beépített Claude Code-ja önállóan még nincs bejelentkezve.
   Egy hosszú életű fiók-token kell (a Pro előfizetésedre megy). Egy terminálban:
   ```powershell
   & (Get-ChildItem "$env:LOCALAPPDATA\Claude-Data\*\claude-code\*\*\claude.exe" | Sort-Object LastWriteTime | Select-Object -Last 1).FullName setup-token
   ```
   A böngészőben jóváhagyod, a kiírt tokent pedig ugyanígy elteszed:
   ```powershell
   [Environment]::SetEnvironmentVariable("CLAUDE_CODE_OAUTH_TOKEN", "<ide a token>", "User")
   ```
3. **Új terminál** (hogy lássa a változókat), aztán indítás a repó mappájából:
   ```powershell
   powershell -ExecutionPolicy Bypass -File figyelo\indit.ps1
   ```
   A Műhelyben az agent lámpája zöld lesz. Írj a Chat All-ba – pár másodperc (az első válasznál a nagy előzmény miatt
   akár egy-két perc) múlva jön a 🤖 válasz.

Helyi próba: `figyelo\indit.ps1 -Helyi` (a `npm run dev` mellett), Claude nélkül: `-Szaraz`.

## Költség

Minden válasz egy `claude -p` futás a folytatott beszélgetésen: a teljes előzmény újra beolvasódik (cache-ből olcsóbb),
ezért egy hosszú beszélgetés folytatása a Pro limitből érezhetően visz. Ha sok lesz: `DD_CLAUDE_FOLYTAT=uj` (friss szál,
a mezőt és a chatet akkor is látja), vagy a `.claude_figyelo.json` törlésével újrakezdés.

## Parancsok a Chat All-ban (csak a gazda üzenetére)
- `@claude tervezd <mit>` – a Claude (csak olvas) legfeljebb 6 lépést javasol; a figyelő felveszi őket a nyitott láncba (⚙, tervezett). A lépések a csomópont mezőn látszanak, a chatbe csak egy sor megy.
- `@claude fejleszd [T1 T2 ...]` – lépés nélkül az aktuális stádium összes tervezett lépése, sorszám szerint, egymás után (ha egy elbukik, megáll); a gépen egy **író jogú** Claude (ebben a mappában, `acceptEdits`, Bash csak node / npm run / npx wrangler / git status·diff·log·add·commit) megcsinálja a lépést: CLAUDE.md, munka, helyi próba, Napló, **helyi commit**. Push, reset, checkout, stash tiltva. A lépés a mezőn: tervezett → fut → kész / elbukott, a kimenet (commit, próba) a lépésen. Egyszerre egy fejlesztés; stop/vész alatt új lépés nem indul; közben a figyelő tovább válaszol. Jóváhagyás és push: a humán.
- `@claude pushold` (a vezérlőpult **⇪ Pushold** gombja is ezt írja a chatbe) – a gépen `git pull --rebase`, majd push a main-re (élesítés). Csak a gazda kérheti; nem commitolt változásnál és futó fejlesztés közben nem pushol; az eredményt egy sorban a chatbe írja.

## Browser agent (Web search modul)
A Műhelyben az E panel „Web search” sora nyitja (vagy `/#dd-web`). A humán felvesz egy keresést (kérdés, források, modell: haiku | sonnet), az „vár” állapotba kerül. A figyelő 10 mp-enként elviszi a legrégebbit (fut), a gép ideiglenes mappájában `claude -p --model <modell>`-lel lefuttatja (csak WebSearch és WebFetch, legfeljebb 10 kör), és visszaírja (kész / hiba, összefoglaló + linkek). Egyszerre egy keresés. Az eredmény a modulban látszik, a chatbe nem megy.

**Értesítés (Web Push):** a modulban az „Értesítések bekapcsolása” gomb. Kész keresés után a szerver csenget (adat nélkül), a service worker kiolvassa, mi lett kész, és az app ikonjával értesít; kattintásra a modul nyílik. Telefonon a telepített appban működik (iPhone-on iOS 16.4+, a főképernyőről). **Kulcs:** nincs teendő: a szerver első használatkor maga generálja a VAPID-kulcspárt, és a D1-ben (`dd_kulcs`) tartja. Ha mégis Cloudflare-titokba tennétek (`VAPID_PUBLIC`, `VAPID_PRIVATE`; generálás: `node figyelo/vapid_kulcs.mjs`), az elsőbbséget kap — de a csere után mindenkinek újra fel kell iratkoznia.
