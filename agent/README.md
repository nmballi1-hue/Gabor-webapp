# Helyi agent: a saját modellel dolgozik az appon

Ha egy GitHub issue-ra rákerül az **`agent`** címke, Dani gépén a helyi modell (gemma-4-12b-heretic-Q6_K,
Ollamában) az [Aider](https://aider.chat) segítségével megcsinálja a feladatot, és **PR-t nyit**.
A `main` ágra soha nem ír, így élesre csak az kerül, amit Dani vagy Gábor átnéz és mergel.

```
issue + `agent` címke ─► GitHub Actions ─► self-hosted runner (Dani gépe)
                                            └─ agent/futtat.py ─► Aider ─► Ollama (localhost:11434)
                                            └─ új ág: agent/issue-<szám>-... ─► PR a main felé + komment az issue-n
```

## Használat (Dani és Gábor, telefonról is)
1. Nyiss egy issue-t: **Issues → New issue**. A címe legyen a feladat, a leírásba írd le pontosan, mit szeretnél
   (melyik fül, mit csináljon, mi legyen a szöveg). Minél konkrétabb, annál jobb, mert a helyi modell kicsi.
2. Jobb oldalt **Labels → `agent`**.
3. Pár perc múlva az agent kommentel az issue-n: „Nekiálltam”, aztán a PR linkje (vagy a hiba oka).
4. Nézd át a PR-t. Ha jó: **Merge** (ez élesít). Ha nem: zárd le, pontosítsd az issue-t, és vedd le, majd tedd vissza a címkét.

Csak akkor fut, ha Dani gépe be van kapcsolva és be van jelentkezve (az Ollama a bejelentkezéssel indul). Ha nem, a feladat
sorban áll, és elindul, amint a gép újra elérhető.

## Egyszeri beállítás Dani gépén (Windows, kb. 10 perc + a letöltések)
Mindent az `agent/telepit.ps1` csinál meg: Ollama, Git, Python 3.12 és Aider telepítése, a GGUF-ból Ollama-modell
(32768-as kontextussal), a GitHub runner bekötése szolgáltatásként. Ami már megvan, azt kihagyja, így bármikor újrafuttatható.

1. **Runner-token:** nyisd meg a https://github.com/nmballi1-hue/gabor-webapp/settings/actions/runners/new oldalt
   (Windows). A *Configure* részben a `./config.cmd --url ... --token XXXXX` sorból másold ki a `--token` utáni részt.
   Egy óráig érvényes.
2. **Szkript letöltése:** https://github.com/nmballi1-hue/gabor-webapp/blob/main/agent/telepit.ps1 → jobb fent
   **Download raw file** (a Letöltések mappába kerül).
3. **Futtatás:** Start menü → *PowerShell* → jobb klikk → **Futtatás rendszergazdaként**, és:
   ```
   powershell -ExecutionPolicy Bypass -File $HOME\Downloads\telepit.ps1 -Token XXXXX
   ```
   A GGUF-ot magától megkeresi: előbb a szokásos helyeken, aztán minden helyi meghajtón (ez pár perc is lehet).
   Ha nem találja, kilistázza a talált .gguf fájlokat; akkor add meg: `-Gguf "D:\modellek\gemma-4-12b-heretic-Q6_K.gguf"`.
   Újrafuttatás a telepítések nélkül, a modelltől: tedd hozzá a `-CsakModell` kapcsolót. Ha kevés a memória: `-Kontextus 16384`
   (és a runner `.env` fájljába `AGENT_KONTEXTUS=16384`).
4. **Engedély a PR-nyitásra:** https://github.com/nmballi1-hue/gabor-webapp/settings/actions → lent **Workflow permissions** →
   pipáld be: **Allow GitHub Actions to create and approve pull requests** → **Save**.
   (Enélkül is megy, csak akkor a PR helyett egy linket kapsz az issue-n, amivel egy kattintással megnyitod.)
5. **Próba:** nyiss egy issue-t „Próba: írd át az Ötletek fül címét Ötletfalra” címmel, és tedd rá az `agent` címkét.

Ha a szkript hibát ír, a piros sor megmondja, mi hiányzik; javítás után nyugodtan futtasd újra.
LM Studio nem kell. Más szerver is jó, ha OpenAI-kompatibilis (pl. llama.cpp `llama-server`: `AGENT_API_BASE=http://localhost:8080/v1`).
Nem Windowson: a runnert a runners/new oldal macOS/Linux parancsaival kösd be (`helyi-agent` címkével), az Ollamába pedig
`ollama create gemma-4-12b-heretic -f Modelfile` (benne `FROM ./a.gguf` és `PARAMETER num_ctx 32768`).

## Beállítások
Az alapértékek az `agent/beallitas.json`-ban vannak. A gépen a runner mappájában (pl. `C:\actions-runner\.env`)
soronként `NÉV=érték` formában felülírhatók, utána a runner szolgáltatást újra kell indítani:

| Név | Alap | Mire jó |
|---|---|---|
| `AGENT_API_BASE` | `http://localhost:11434/v1` | Az OpenAI-kompatibilis szerver (Ollama; llama-server: `:8080/v1`) |
| `AGENT_MODELL` | `gemma-4-12b-heretic` | A modell neve; ha a szerveren más néven fut, a legjobban illőt (vagy az első gemmát) választja |
| `AGENT_KONTEXTUS` | `32768` | A modell kontextushossza (egyezzen a telepítéskor megadottal) |
| `AGENT_SZERKESZTES` | `whole` | Aider szerkesztési mód; `diff` gyorsabb, de kis modellel hibázhat |

## Mit szabad az agentnek
- Csak olvassa a `CLAUDE.md`-t és az `ARCHITEKTURA.md`-t; a generált Double-Double fájlokhoz, a workflow-khoz
  és a titkokhoz nem nyúlhat (ha mégis, a `futtat.py` visszavonja, és a PR-ban jelzi).
- Csak Dani (`nmballi1-hue`) és Gábor (`dtholdings18-beep`) indíthatja; mást a workflow kihagy.
- Saját ágra tol (`agent/issue-<szám>-...`), PR-t nyit, a `main`-re nem ír. A token a workflow saját, erre a repóra
  szóló `GITHUB_TOKEN`-je; ha kell külön token, az `AGENT_TOKEN` titok felülírja.

## Helyi próba a runner nélkül
```
py -3.12 agent/futtat.py --ellenoriz            # eléri-e a modellt
py -3.12 agent/futtat.py --proba "a feladat"    # csak helyben módosít, nincs commit/push/PR
```
