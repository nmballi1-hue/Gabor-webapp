"""Helyi agent: egy GitHub issue-t megold a helyi modellel (Aider), és PR-t nyit.

A .github/workflows/helyi-agent.yml hívja a self-hosted runneren (Dani gépén), a repó gyökeréből.
Környezet: GH_TOKEN, REPO (owner/név), ISSUE (szám), INDITO (ki indította).
Beállítás: agent/beallitas.json, a gépen AGENT_* környezeti változókkal felülírható.
Soha nem ír a main ágra: új ágat (agent/issue-<n>-...) tol fel, és PR-t nyit a main felé.

Helyi próba (push és PR nélkül):  python agent/futtat.py --proba "a feladat szövege"
Csak a modell elérhetősége:      python agent/futtat.py --ellenoriz
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import unicodedata
import urllib.error
import urllib.request

GYOKER = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(GYOKER)


def beallitas():
    with open(os.path.join("agent", "beallitas.json"), encoding="utf-8") as f:
        b = json.load(f)
    env = os.environ.get
    b["api_base"] = (env("AGENT_API_BASE") or b["api_base"]).rstrip("/")
    b["modell"] = env("AGENT_MODELL") or b["modell"]
    b["kontextus"] = int(env("AGENT_KONTEXTUS") or b["kontextus"])
    b["szerkesztes"] = env("AGENT_SZERKESZTES") or b["szerkesztes"]
    b["api_key"] = env("AGENT_API_KEY") or "helyi"
    return b


def naplo(s):
    print(s, flush=True)


def git(*args, check=True, nyers=False):
    r = subprocess.run(["git", *args], capture_output=True, text=True, encoding="utf-8")
    if check and r.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)}: {r.stderr.strip()}")
    return r.stdout if nyers else r.stdout.strip()


# ---- GitHub REST ----
def gh(method, path, adat=None):
    req = urllib.request.Request(
        os.environ.get("GITHUB_API_URL", "https://api.github.com") + f"/repos/{os.environ['REPO']}{path}",
        method=method,
        data=json.dumps(adat).encode() if adat is not None else None,
        headers={
            "Authorization": f"Bearer {os.environ['GH_TOKEN']}",
            "Accept": "application/vnd.github+json",
            "User-Agent": "helyi-agent",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"GitHub {method} {path}: {e.code} {e.read().decode(errors='replace')[:300]}")


def komment(issue, szoveg):
    try:
        gh("POST", f"/issues/{issue}/comments", {"body": szoveg + "\n\n_– helyi agent_"})
    except Exception as e:  # a komment hibája ne buktassa el a futást
        naplo(f"Komment nem ment ki: {e}")


# ---- a helyi modell ----
def modellek(b):
    req = urllib.request.Request(b["api_base"] + "/models", headers={"Authorization": "Bearer " + b["api_key"]})
    with urllib.request.urlopen(req, timeout=10) as r:
        return [m["id"] for m in json.loads(r.read()).get("data", [])]


def modell_valasztas(b):
    """A beállított modell, vagy ha a szerver más néven tölti be, a hozzá leginkább illő."""
    try:
        ids = modellek(b)
    except Exception as e:
        raise RuntimeError(
            f"Nem érem el a helyi modellt itt: {b['api_base']} ({e}). "
            "Fut az Ollama (tálcán a láma ikon), és megvan a modell (ollama list)? Telepítés: agent/telepit.ps1."
        )
    if not ids:
        raise RuntimeError(f"A {b['api_base']} szerveren nincs betöltött modell.")
    if b["modell"] in ids:
        return b["modell"]
    kulcs = b["modell"].lower()
    for jelolt in (kulcs, "gemma"):
        illo = [i for i in ids if jelolt in i.lower() or i.lower() in kulcs]
        if illo:
            return illo[0]
    naplo(f"A(z) {b['modell']} nincs a listán ({', '.join(ids)}), az elsőt használom.")
    return ids[0]


def utasitas(cim, torzs, b):
    tiltott = ", ".join(b["tiltott_fajlok"])
    return f"""Te a gabor-webapp repó helyi fejlesztő agentje vagy (Dani és Gábor közös webappja).
Először olvasd el a CLAUDE.md-t (szabályok, állapot) és az ARCHITEKTURA.md-t (hol mi van): ezeket csak olvasd.
A feladat egy GitHub issue:

# {cim}

{torzs or '(nincs leírás)'}

Szabályok:
- Csak a feladathoz szükséges, kicsi, célzott változtatást csináld. Sima HTML/JS, keretrendszer nélkül (public/index.html, functions/api/<név>.js).
- A felület szövegei magyarul legyenek.
- Ezekhez ne nyúlj: {tiltott}. Jelszót, tokent ne írj fájlba.
- Ha új fájlt hozol létre, írj hozzá egy rövid magyarázatot az architektura.dekl.json "fajlok" részébe.
- Ha a feladat nem egyértelmű, a lehető legvalószínűbb értelmezést csináld meg.
"""


def aider(feladat, modell, b):
    meta = {f"openai/{modell}": {
        "max_input_tokens": b["kontextus"], "max_output_tokens": 8192, "max_tokens": 8192,
        "input_cost_per_token": 0, "output_cost_per_token": 0,
        "litellm_provider": "openai", "mode": "chat",
    }}
    tmp = tempfile.mkdtemp(prefix="helyi-agent-")
    meta_f = os.path.join(tmp, "modell.json")
    with open(meta_f, "w", encoding="utf-8") as f:
        json.dump(meta, f)
    env = dict(os.environ, OPENAI_API_BASE=b["api_base"], OPENAI_API_KEY=b["api_key"])
    env.pop("GH_TOKEN", None)  # a modell ne lássa a tokent
    parancs = [
        sys.executable, "-m", "aider",
        "--model", f"openai/{modell}",
        "--model-metadata-file", meta_f,
        "--edit-format", b["szerkesztes"],
        "--map-tokens", str(b["map_tokens"]),
        "--yes-always", "--no-auto-commits", "--no-dirty-commits", "--no-gitignore",
        "--no-check-update", "--no-show-model-warnings", "--analytics-disable",
        "--no-pretty", "--no-stream", "--no-auto-lint",
        "--input-history-file", os.path.join(tmp, "input.txt"),
        "--chat-history-file", os.path.join(tmp, "chat.md"),
        "--timeout", "600",
    ]
    for f in b["csak_olvasasra"]:
        parancs += ["--read", f]
    parancs += ["--message", feladat]
    naplo(f"Aider indul: {modell} @ {b['api_base']}")
    try:
        r = subprocess.run(parancs, env=env, timeout=b["idokorlat_perc"] * 60,
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        kimenet = (r.stdout or "") + (r.stderr or "")
    except subprocess.TimeoutExpired as e:
        kimenet = f"(időtúllépés: {b['idokorlat_perc']} perc)\n" + str(e.stdout or "")
    naplo(kimenet)
    return kimenet


def tiltottak_vissza(b):
    """A tiltott fájlok változását visszavonja, és visszaadja, mit vont vissza."""
    vissza = []
    valtozott = git("status", "--porcelain", "--untracked-files=all", nyers=True).splitlines()
    for sor in valtozott:
        ut = sor[3:].split(" -> ")[-1].strip().strip('"')
        if any(ut == t or ut.startswith(t) for t in b["tiltott_fajlok"]) or ut.startswith(".aider"):
            if sor.startswith("??") or sor.startswith("A"):
                git("rm", "-q", "--cached", "--ignore-unmatch", "--", ut)
                p = os.path.join(GYOKER, ut)
                if os.path.isfile(p):
                    os.remove(p)
            else:
                git("checkout", "HEAD", "--", ut)
            if not ut.startswith(".aider"):
                vissza.append(ut)
    return vissza


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:40] or "feladat"


def main():
    b = beallitas()
    args = sys.argv[1:]
    if args[:1] == ["--ellenoriz"]:
        m = modell_valasztas(b)
        naplo(f"RENDBEN: a modell elérhető: {m} @ {b['api_base']}")
        return
    if args[:1] == ["--proba"]:
        modell = modell_valasztas(b)
        aider(utasitas("Helyi próba", " ".join(args[1:]), b), modell, b)
        tiltottak_vissza(b)
        naplo("Próba kész, a változás itt van (git diff); nincs commit, push, PR.")
        return

    issue = int(os.environ["ISSUE"])
    try:
        adat = gh("GET", f"/issues/{issue}")
        cim, torzs = adat["title"], adat.get("body") or ""
        modell = modell_valasztas(b)
        komment(issue, f"Nekiálltam (indította: @{os.environ.get('INDITO', '?')}, modell: `{modell}`).")

        ag = f"agent/issue-{issue}-{slug(cim)}"
        if ag in ("main", "master"):
            raise RuntimeError("A main ágra nem írok.")
        git("config", "user.name", "helyi-agent")
        git("config", "user.email", "helyi-agent@users.noreply.github.com")
        git("checkout", "-B", ag, "origin/main")

        kimenet = aider(utasitas(cim, torzs, b), modell, b)
        vissza = tiltottak_vissza(b)
        git("add", "-A")
        if not git("status", "--porcelain"):
            vege = kimenet.strip()[-1500:]
            komment(issue, "A modell nem változtatott semmit. Pontosítsd a leírást, vedd le és tedd vissza "
                           f"az `agent` címkét.\n\n<details><summary>Az agent kimenete</summary>\n\n```\n{vege}\n```\n</details>")
            return
        git("commit", "-q", "-m", f"Helyi agent: {cim} (#{issue})\n\nModell: {modell}")
        git("push", "-f", "origin", f"HEAD:refs/heads/{ag}")

        torzs_pr = (f"Az #{issue} issue alapján a helyi agent ({modell}, Aider) készítette.\n\n"
                    f"Closes #{issue}\n\n**Élesítés előtt nézd át, és próbáld ki helyben.** "
                    "A merge a main ágra élesít.")
        if vissza:
            torzs_pr += "\n\nVisszavont, tiltott fájl-változások: " + ", ".join(f"`{v}`" for v in vissza)
        nyitott = gh("GET", f"/pulls?head={os.environ['REPO'].split('/')[0]}:{ag}&state=open")
        if nyitott:
            pr = nyitott[0]
        else:
            try:
                pr = gh("POST", "/pulls", {"title": f"Agent: {cim}", "head": ag, "base": "main", "body": torzs_pr})
            except RuntimeError as e:
                # Ha a repóban nincs engedélyezve, hogy az Actions PR-t nyisson: egy kattintásos link.
                link = f"https://github.com/{os.environ['REPO']}/compare/main...{ag}?expand=1"
                komment(issue, f"Az ág fent van (`{ag}`), de a PR-t nem tudtam megnyitni ({str(e)[:120]}). "
                               f"Egy kattintással megnyithatod: {link}")
                return
        komment(issue, f"Kész, a PR: {pr['html_url']}")
        naplo(f"PR: {pr['html_url']}")
    except Exception as e:
        komment(issue, f"Hiba, nem sikerült: {e}")
        raise


if __name__ == "__main__":
    main()
