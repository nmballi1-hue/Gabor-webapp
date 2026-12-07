// Mentes es verzio: verzioszam, TERKEP.md (a csomag terkepe embernek es AI-nak), git-cimke es teljes zip.
//   node mentes.mjs [patch|minor|major] "mit tartalmaz"   - uj verzio: terkep, commit, cimke, zip az output/ mappaba
//   node mentes.mjs terkep                                 - csak a TERKEP.md ujrageneralasa (nincs commit)
// A zip a git HEAD tartalma (titok nincs benne: .dev.vars, .env a .gitignore-ban), plusz a Muhely deklaracioja
// (C:/Muhely/domain/double.json, ha a gepen van). Elesbe a pusholassal kerul: git push --follow-tags.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ITT = fileURLToPath(new URL(".", import.meta.url));
const ut = (p) => fileURLToPath(new URL(p, import.meta.url));
const git = (...a) => execFileSync("git", a, { cwd: ITT, encoding: "utf8" }).trim();
const olvas = (p, alap) => { try { return JSON.parse(readFileSync(ut(p), "utf8")); } catch { return alap; } };
const MUHELY_DEKL = "C:/Muhely/domain/double.json";

const [mod = "patch", megjegyzes = ""] = process.argv.slice(2);
const verzioAdat = olvas("data/verzio.json", { verzio: "0.0.0", mentesek: [] });

// ---------------------------------------------------------------- TERKEP.md
async function terkep(v, datum, commit) {
  const a = olvas("data/architektura.json", {});
  const dd = await import("./functions/_dd_sema.js");
  const sor = [];
  const p = (...x) => sor.push(...x);
  p(`# Intuition – térkép`, ``,
    `> Verzió **v${v}** · ${datum}${commit ? ` · commit \`${commit}\`` : ""}  `,
    `> Generált fájl (\`node mentes.mjs\`), kézzel ne szerkeszd. Ez a csomag belépési pontja: embernek és AI-nak is innen indulj.`, ``,
    `## Mi ez`, ``, a.bevezeto || "", ``,
    `- **Élő:** https://gabor-webapp.pages.dev (belépés: a \`USERS\` titokban lévő felhasználók)`,
    `- **Repó:** https://github.com/nmballi1-hue/Gabor-webapp (a \`main\` ág minden pusha élesít)`,
    `- **Gazdák:** Dani és Gábor; mindkettőjük mellett egy Claude-agent fejleszt (lásd \`CLAUDE.md\`).`, ``,
    `## Honnan indulj`, ``,
    `1. **Ez a fájl** – mi ez, mi hol van.`,
    `2. **\`CLAUDE.md\`** – a két agent közös felülete: szabályok, állapot, napló (mindig ez az igazság).`,
    `3. **\`ARCHITEKTURA.md\`** – a teljes, kódból kinyert összefoglaló (\`node architektura.mjs\` frissíti).`,
    `4. Kódot célzottan nyiss: \`node architektura.mjs keres <szó>\` megmondja, hol van (fájl:sor).`, ``,
    `### Helyi futtatás`, ``,
    "```powershell",
    `npm install`,
    `copy .dev.vars.example .dev.vars   # USERS=nev:jelszo,... és SESSION_SECRET – saját értékekkel`,
    `npm run dev                         # http://localhost:8788`,
    "```", ``,
    `### Élesítés és mentés`, ``,
    `- Élesítés: \`git pull --rebase\`, majd push a \`main\`-re (GitHub Actions → Cloudflare Pages, 2–4 perc).`,
    `- Új verzió: \`node mentes.mjs patch "mit tartalmaz"\` → TERKEP.md, commit, \`v…\` cimke, zip az \`output/\` mappába; aztán \`git push --follow-tags\`.`,
    `- Visszaállás egy verzióra: \`git checkout v<verzió>\` (megnézni) – vagy a zip kicsomagolása.`, ``);

  p(`## A felület`, ``);
  for (const f of a.fulek || []) p(`- **${f.label}** (\`#${f.id}\`)`);
  p(``, `**Műhely (Double-Double)** – a két humán és a két agent közös fejlesztési nézete:`,
    `- bal felül a modul-ikonok: **Agentek** (kék), **Eszközök** (zöld), **Metaeszközök** (narancs) – felugró ablakban;`,
    `- jobb felül a főmenü: **Frissítés**, **Mentés/verzió**, skinválasztó (Snow, Elegantó, Feladatkezelő);`,
    `- középen a **csomópont mező** (lánc, stádiumok, lépések, napló), jobbra a **Chat All**, alul a **vezérlőpult** (A, S, C, All, i, E, ME, vészleállító).`, ``);

  p(`## Double-Double: a vezérlési lánc`, ``,
    `Egy **lánc** három stádiumon megy át: ${dd.STADIUMOK.join(" → ")}. Minden változás egy **trigger**; minden döntés (alkalmazva / elutasítva) a \`dd_trigger_naplo\`-ba kerül. A séma forrása a Műhely \`double.json\`-ja (a csomagban: \`muhely_deklaracio/double.json\`), belőle generálódik a \`dd/sema.json\` → \`functions/_dd_sema.js\` (\`node dd_gen.mjs\`).`, ``,
    `| Trigger | Mit csinál | Ki adhatja | Stádium |`, `|---|---|---|---|`);
  for (const [k, t] of Object.entries(dd.TRIGGEREK)) p(`| \`${k}\` | ${t.cim}${t.hatas ? ` (${t.hatas})` : ""} | ${t.ki} | ${Array.isArray(t.stadium) ? t.stadium.join(", ") : t.stadium} |`);
  p(``, `**Agentek a gépen:** az agent a webappban jön létre (A gomb), egyszer kapott tokennel (\`Authorization: Bearer …\`, a D1-ben csak a hash) 10 mp-enként lekérdez: \`GET /api/dd/agent/allapot\`, ír: \`POST /api/dd/agent/lepes/<id>\`, \`/api/dd/agent/chat\`, \`/api/dd/agent/jel\`. A webapp nem nyúl be a gépre.`, ``);

  p(`## API-végpontok`, ``, `| Útvonal | Metódus | Fájl |`, `|---|---|---|`);
  for (const e of a.api || []) p(`| \`${e.route}\` | ${e.methods.join(", ")} | \`${e.file}\` |`);
  p(``, `## Adattáblák (D1)`, ``);
  for (const t of a.tablak || []) p(`- **${t.name}**: ${t.columns.join(", ")}`);
  p(``, `## Mappák és fájlok`, ``);
  const fajlok = a.fajlok || [];
  for (const m of a.mappak || []) {
    p(`### \`${m.path}\``, ``, m.leiras || "", ``);
    const benne = fajlok.filter((f) => (f.path.includes("/") ? f.path.slice(0, f.path.lastIndexOf("/") + 1) : "./") === m.path);
    for (const f of benne) p(`- \`${f.path}\` – ${f.leiras || ""}`);
    if (benne.length) p(``);
  }
  p(`## Eszközök (szkriptek)`, ``);
  for (const e of a.eszkozok || []) p(`- **\`${e.file}\`** – ${e.summary}${e.usage ? `  \n  ${e.usage.map((u) => `\`${u}\``).join(" · ")}` : ""}`);
  p(`- **\`mentes.mjs\`** – verzió, TERKEP.md, git-cimke és teljes zip (\`node mentes.mjs patch "mit"\`).`, ``);
  p(`## Ami nincs a csomagban`, ``,
    `- **Titkok:** \`.dev.vars\`, \`.env\`, a \`USERS\` és a \`SESSION_SECRET\` (Cloudflare-en és GitHub Secretsben vannak). Agent-tokenek sehol nincsenek a repóban.`,
    `- **Adat:** az éles D1 tartalma (ötletek, üzenetek, láncok) – az a Cloudflare-en él.`,
    `- **Függőségek:** \`node_modules/\` (\`npm install\` hozza), a helyi \`.wrangler/\` állapot.`, ``);
  p(`## Verziók`, ``);
  for (const m of [...verzioAdat.mentesek].reverse()) p(`- **v${m.verzio}** · ${m.datum.slice(0, 10)}${m.commit ? ` · \`${m.commit}\`` : ""} – ${m.megjegyzes || ""}`);
  p(``);
  writeFileSync(ut("TERKEP.md"), sor.join("\n"));
}

// ---------------------------------------------------------------- futas
if (mod === "terkep") {
  await terkep(verzioAdat.verzio, new Date().toISOString().slice(0, 10), git("rev-parse", "--short", "HEAD"));
  console.log("TERKEP.md ujrageneralva.");
  process.exit(0);
}
if (!["patch", "minor", "major"].includes(mod)) { console.log('Hasznalat: node mentes.mjs [patch|minor|major] "mit tartalmaz" | terkep'); process.exit(1); }

// csak tiszta allapotbol (a verzio = pontosan egy commit); a Claude-ora adata kivetel
const piszkos = git("status", "--porcelain").split("\n").filter((s) => s && !/data\/(claude_orak|token_elszamolas)\.json$/.test(s));
if (piszkos.length) { console.log("Elobb commitold a valtozasokat:\n" + piszkos.join("\n")); process.exit(1); }

const [M, m, pt] = verzioAdat.verzio.split(".").map(Number);
const uj = mod === "major" ? `${M + 1}.0.0` : mod === "minor" ? `${M}.${m + 1}.0` : `${M}.${m}.${pt + 1}`;
const datum = new Date().toISOString();
verzioAdat.verzio = uj;
verzioAdat.datum = datum;
verzioAdat.mentesek.push({ verzio: uj, datum, megjegyzes: megjegyzes || "mentes", commit: null });
writeFileSync(ut("data/verzio.json"), JSON.stringify(verzioAdat, null, 2) + "\n");

execFileSync("node", ["architektura.mjs"], { cwd: ITT, stdio: "ignore" });
await terkep(uj, datum.slice(0, 10), null);
git("add", "data/verzio.json", "TERKEP.md", "ARCHITEKTURA.md", "data/architektura.json", "data/claude_orak.json", "data/token_elszamolas.json");
git("commit", "-q", "-m", `Mentes v${uj}: ${megjegyzes || "mentes"}`);
git("tag", "-a", `v${uj}`, "-m", `Intuition v${uj}: ${megjegyzes || "mentes"}`);
const commit = git("rev-parse", "--short", "HEAD");

mkdirSync(ut("output/"), { recursive: true });
const nev = `Intuition_v${uj}_${datum.slice(0, 10)}`;
const zip = ut(`output/${nev}.zip`);
git("archive", "--format=zip", `--prefix=${nev}/`, "-o", zip, "HEAD");
if (existsSync(MUHELY_DEKL)) {
  const py = spawnSync("python", ["-c",
    "import sys,zipfile; z=zipfile.ZipFile(sys.argv[1],'a',zipfile.ZIP_DEFLATED); z.write(sys.argv[2], sys.argv[3]); z.close()",
    zip, MUHELY_DEKL, `${nev}/muhely_deklaracio/double.json`], { encoding: "utf8" });
  if (py.status !== 0) console.warn("A Muhely-deklaracio kimaradt a zipbol:", py.stderr);
}
console.log(`Mentve: v${uj} (commit ${commit}, cimke v${uj})\n  zip: ${zip}\n  elesbe: git push --follow-tags`);
