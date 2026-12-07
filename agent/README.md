# Helyi agent: a saját modellel dolgozik az appon

Ha egy GitHub issue-ra rákerül az **`agent`** címke, Dani gépén a helyi modell (gemma-4-12b-heretic-Q6_K,
LM Studióban) az [Aider](https://aider.chat) segítségével megcsinálja a feladatot, és **PR-t nyit**.
A `main` ágra soha nem ír, így élesre csak az kerül, amit Dani vagy Gábor átnéz és mergel.

```
issue + `agent` címke ─► GitHub Actions ─► self-hosted runner (Dani gépe)
                                            └─ agent/futtat.py ─► Aider ─► LM Studio (localhost:1234)
                                            └─ új ág: agent/issue-<szám>-... ─► PR a main felé + komment az issue-n
```

## Használat (Dani és Gábor, telefonról is)
1. Nyiss egy issue-t: **Issues → New issue**. A címe legyen a feladat, a leírásba írd le pontosan, mit szeretnél
   (melyik fül, mit csináljon, mi legyen a szöveg). Minél konkrétabb, annál jobb, mert a helyi modell kicsi.
2. Jobb oldalt **Labels → `agent`**.
3. Pár perc múlva az agent kommentel az issue-n: „Nekiálltam”, aztán a PR linkje (vagy a hiba oka).
4. Nézd át a PR-t. Ha jó: **Merge** (ez élesít). Ha nem: zárd le, pontosítsd az issue-t, és vedd le, majd tedd vissza a címkét.

Csak akkor fut, ha Dani gépe be van kapcsolva, a runner és az LM Studio szervere fut. Ha nem, a feladat
sorban áll, és elindul, amint a gép újra elérhető.

## Egyszeri beállítás Dani gépén (Windows, kb. 15 perc)

**1. LM Studio szerver**
- Töltsd be a `gemma-4-12b-heretic-Q6_K` modellt. Betöltéskor a **Context Length** legyen **32768**
  (ha nem fér a memóriába, legalább 16384, és akkor a runner `.env` fájljába: `AGENT_KONTEXTUS=16384`).
- **Developer** fül → **Start Server** (port 1234). A beállításoknál kapcsold be, hogy induláskor magától induljon.

**2. Git** – ha még nincs: https://git-scm.com/download/win, minden kérdésre Enter.

**3. Runner** (ez köti a gépet a repóhoz)
- https://github.com/nmballi1-hue/gabor-webapp/settings/actions/runners/new → **Windows**, **x64**.
- Az ott látható parancsokat másold be sorban egy PowerShell ablakba (a `Download` és a `Configure` részt).
- A `config.cmd` kérdéseinél: runner group: **Enter**, name: **Enter**, labels: **`helyi-agent`**, work folder: **Enter**,
  „run as service”: **Y**, a felhasználónál **Enter**. Így a géppel együtt indul, ablakot sem kell nyitva hagyni.

**4. Engedély a PR-nyitásra**
- https://github.com/nmballi1-hue/gabor-webapp/settings/actions → lent **Workflow permissions** →
  pipáld be: **Allow GitHub Actions to create and approve pull requests** → **Save**.
  (Enélkül is megy, csak akkor a PR helyett egy linket kapsz az issue-n, amivel egy kattintással megnyitod.)

**5. Próba** – nyiss egy issue-t „Próba: írd át az Ötletek fül címét Ötletfalra” címmel, és tedd rá az `agent` címkét.

Ha nem Windows: a 3. pontban macOS-t vagy Linuxot válassz, a többi ugyanaz (az LM Studio helyett Ollama is jó:
`AGENT_API_BASE=http://localhost:11434/v1`).

## Beállítások
Az alapértékek az `agent/beallitas.json`-ban vannak. A gépen a runner mappájában (pl. `C:\actions-runner\.env`)
soronként `NÉV=érték` formában felülírhatók, utána a runner szolgáltatást újra kell indítani:

| Név | Alap | Mire jó |
|---|---|---|
| `AGENT_API_BASE` | `http://localhost:1234/v1` | Az OpenAI-kompatibilis szerver (LM Studio, Ollama: `:11434/v1`, llama-server: `:8080/v1`) |
| `AGENT_MODELL` | `gemma-4-12b-heretic` | A modell neve; ha a szerveren más néven fut, a legjobban illőt (vagy az első gemmát) választja |
| `AGENT_KONTEXTUS` | `32768` | A modell kontextushossza (egyezzen az LM Studióban beállítottal) |
| `AGENT_SZERKESZTES` | `whole` | Aider szerkesztési mód; `diff` gyorsabb, de kis modellel hibázhat |

## Mit szabad az agentnek
- Csak olvassa a `CLAUDE.md`-t és az `ARCHITEKTURA.md`-t; a generált Double-Double fájlokhoz, a workflow-khoz
  és a titkokhoz nem nyúlhat (ha mégis, a `futtat.py` visszavonja, és a PR-ban jelzi).
- Csak Dani (`nmballi1-hue`) és Gábor (`dtholdings18-beep`) indíthatja; mást a workflow kihagy.
- Saját ágra tol (`agent/issue-<szám>-...`), PR-t nyit, a `main`-re nem ír. A token a workflow saját, erre a repóra
  szóló `GITHUB_TOKEN`-je; ha kell külön token, az `AGENT_TOKEN` titok felülírja.

## Helyi próba a runner nélkül
```
py -3.12 -m pip install aider-chat
py -3.12 agent/futtat.py --ellenoriz            # eléri-e a modellt
py -3.12 agent/futtat.py --proba "a feladat"    # csak helyben módosít, nincs commit/push/PR
```
