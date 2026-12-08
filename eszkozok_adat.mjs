// Az Eszkozok nezet-moduljainak adata (Muhely: E lista). Gabor gepen fut, mert a forrasok egy resze a Muhelyben el
// (C:/Muhely); a repobol is gyujt. Kimenet: data/eszkozok.json (a /api/eszkozok adja a feluletnek, a deployjal frissul).
// Hasznalat: node eszkozok_adat.mjs   (a claude_ora.mjs stop is futtatja)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";

const ITT = new URL(".", import.meta.url);
const MUHELY = process.env.MUHELY_DIR || "C:/Muhely";
const ki = { _mi: "generalt: node eszkozok_adat.mjs (kezzel ne szerkeszd)", frissitve: new Date().toISOString() };
const olvas = (p) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return null; } };
const sh = (c) => { try { return execSync(c, { cwd: ITT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };

// GitHub: az utolso commitok (a felulet elsore elo GitHub API-bol olvas; ez a tartalek)
ki.github = {
  repo: "https://github.com/nmballi1-hue/Gabor-webapp",
  commitok: sh('git log -20 --format=%h%x09%an%x09%aI%x09%s').trim().split("\n").filter(Boolean)
    .map((s) => { const [sha, szerzo, ido, uzenet] = s.split("\t"); return { sha, szerzo, ido, uzenet }; }),
};

// Foto: a gepen levo kepek (C:/Muhely/adat alatt) es az app sajat kepei (public/)
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
function kepek(gyoker, mely = 4) {
  const ki = [];
  const jar = (d, m) => { let l = []; try { l = readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of l) { const p = join(d, e.name);
      if (e.isDirectory()) { if (m > 0 && !e.name.startsWith(".") && !e.name.startsWith("models--")) jar(p, m - 1); }
      else if (/\.(jpe?g|png|gif|webp|heic|svg)$/i.test(e.name)) { const st = statSync(p); ki.push({ ut: relative(gyoker, p).split("\\").join("/"), bajt: st.size, ido: st.mtime.toISOString() }); } } };
  jar(gyoker, mely); return ki.sort((a, b) => (a.ido < b.ido ? 1 : -1));
}
if (existsSync(MUHELY)) ki.foto = { hol: "C:/Muhely/adat", gepen: kepek(join(MUHELY, "adat")).slice(0, 60) };
ki.foto_app = kepek(new URL("public", ITT).pathname.replace(/^\/([A-Za-z]:)/, "$1"), 2);

// Adatbazis: a Metriarch SQL-adatbazisa a gepen (tablak es sorszam; node:sqlite, csak olvas)
try {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(join(MUHELY, "adat", "metriarch_sql.db"), { readOnly: true });
  const tablak = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()
    .map(({ name }) => ({ nev: name, sorok: db.prepare(`SELECT COUNT(*) AS n FROM "${name}"`).get().n }));
  ki.adatbazis = { hol: "C:/Muhely/adat/metriarch_sql.db", tablak };
  db.close();
} catch (e) { console.warn("adatbazis kimaradt:", e.message); }

// Muhely: a muhely.py parancsai (domain/cli.json)
const cli = olvas(join(MUHELY, "domain", "cli.json"));
if (cli) ki.muhely = { hol: "C:/Muhely/muhely.py, domain/cli.json", parancsok: (cli.parancsok || []).map(({ kod, mi, kornyezet }) => ({ kod, mi, kornyezet })) };

// Output: a kiadvanyok (domain/kiadvanyok.json)
const kiad = olvas(join(MUHELY, "domain", "kiadvanyok.json"));
if (kiad) ki.output = { hol: "C:/Muhely/domain/kiadvanyok.json -> docs/kiadvanyok/<nev>/", kiadvanyok: Object.entries(kiad.kiadvanyok || {}).map(([kod, k]) => ({ kod, cim: k.cim, mi: k.mi, formatumok: k.formatumok || [], hol: k.hol || [] })) };

// ReadMe AI: az agentek kozos leirasa - a Muhely deklaracioja (double.json readme_ai) es ennek a webappnak a CLAUDE.md-je
const dbl = olvas(join(MUHELY, "domain", "double.json"));
const cmd = (() => { try { return readFileSync(new URL("CLAUDE.md", ITT), "utf8"); } catch { return ""; } })();
const allapot = (/## Állapot[^\n]*\n([\s\S]*?)\n## /.exec(cmd) || [])[1] || "";
ki.readme_ai = { deklaracio: dbl && dbl.readme_ai || null, claude_md: { fejezetek: [...cmd.matchAll(/^## (.+)$/gm)].map((m) => m[1]), allapot: allapot.trim().slice(0, 6000) } };

// ReadMe human: az Olvassel leiras (C:/Muhely/OLVASSEL.md)
try { ki.readme_human = { hol: "C:/Muhely/OLVASSEL.md", szoveg: readFileSync(join(MUHELY, "OLVASSEL.md"), "utf8").slice(0, 20000) }; } catch { /* nincs a gepen */ }

// Terv: a Muhely fejlesztesi tervei (domain/fejlesztesi_terv_*.json) es a webapp lanc-tervezetei (dd/tervek/*.md)
const tervek = [];
for (const f of (() => { try { return readdirSync(join(MUHELY, "domain")); } catch { return []; } })()) {
  const m = /^fejlesztesi_terv_(\d+)\.json$/.exec(f); if (!m) continue;
  const t = olvas(join(MUHELY, "domain", f)); if (!t) continue;
  const sz = Array.isArray(t.szakaszok) ? t.szakaszok : [];
  tervek.push({ szam: Number(m[1]), nev: t.nev, cel: String(t.cel || "").slice(0, 300), kezdet: t.kezdet || null, cimke: t.cimke || null,
    szakaszok: sz.length, lepesek: sz.reduce((s, x) => s + ((x && x.lepesek) || []).length, 0) });
}
const ddTervek = (() => { try { return readdirSync(new URL("dd/tervek", ITT)).filter((f) => f.endsWith(".md")); } catch { return []; } })()
  .map((f) => { const sz = readFileSync(new URL("dd/tervek/" + f, ITT), "utf8"); return { fajl: "dd/tervek/" + f, cim: ((/^# (.+)$/m.exec(sz) || [])[1] || f) }; });
ki.terv = { muhely: tervek.sort((a, b) => b.szam - a.szam), lanc_tervek: ddTervek };

const out = new URL("data/eszkozok.json", ITT);
const regi = olvas(out) || {};
for (const k of Object.keys(regi)) if (!(k in ki) && !k.startsWith("_") && k !== "frissitve") ki[k] = regi[k];   // ami a gepen most nem erheto el, marad
writeFileSync(out, JSON.stringify(ki, null, 2) + "\n");
console.log("eszkozok:", Object.keys(ki).filter((k) => !k.startsWith("_") && k !== "frissitve").join(", "));
