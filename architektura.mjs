// Architektura-kinyero: a kodbol es a deklaraciobol osszefoglalot keszit, hogy egy agentnek
// (Claude) ne kelljen minden fajlt vegigolvasnia.
//
//   node architektura.mjs            -> data/architektura.json (az Architektura fulnek) + ARCHITEKTURA.md (agenteknek)
//   node architektura.mjs ellenoriz  -> elteresek a deklaracio es a kod kozott; 1-es kilepokod, ha van
//   node architektura.mjs keres <szo> -> hol szerepel a szo: fajl:sor, vegpont, tabla (rovid lista)
//
// A magyarazatok forrasa: architektura.dekl.json (kezzel irt). Minden mas a kodbol jon.
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const SKIP = new Set(["node_modules", ".git", ".wrangler", ".env", ".dev.vars", "package-lock.json", "output", "data/architektura.json", "ARCHITEKTURA.md"]);
const TEXT = /\.(js|mjs|json|sql|html|md|toml|yml|yaml|example|webmanifest|svg|txt)$|^\.[a-z]+$|request$/i;

const rel = (p) => relative(ROOT, p).split(sep).join("/");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

function walk(dir = ROOT, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name), r = rel(full);
    if (SKIP.has(name) || SKIP.has(r)) continue;
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else out.push({ path: r, bytes: st.size });
  }
  return out;
}

// A fajl elejen allo megjegyzes (// vagy -- vagy <!-- -->) mint automatikus leiras
function headerComment(path, text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  for (const l of lines) {
    const m = l.match(/^\s*(?:\/\/|--|#)\s?(.*)$/);
    if (m) { if (m[1].trim()) out.push(m[1].trim()); else if (out.length) break; } else if (out.length || l.trim()) break;
  }
  return out.slice(0, 3).join(" ");
}

// Cloudflare Pages Functions fajlalapu utvonalai
function apiRoutes(files) {
  const routes = [];
  for (const f of files.filter((f) => /^functions\/api\/.+\.js$/.test(f.path))) {
    const src = read(f.path);
    let route = "/" + f.path.replace(/^functions\//, "").replace(/\.js$/, "").replace(/\/index$/, "").replace(/\[(\w+)\]/g, ":$1");
    const methods = [...src.matchAll(/export\s+async\s+function\s+onRequest(\w*)/g)].map((m) => (m[1] || "ALL").toUpperCase());
    const actions = [...new Set([...src.matchAll(/action === "(\w+)"/g)].map((m) => m[1]))];
    routes.push({ route, methods, file: f.path, ...(actions.length ? { actions } : {}) });
  }
  return routes;
}

function dbTables() {
  let sql = "";
  try { sql = read("schema.sql"); } catch { return []; }
  const tables = [];
  for (const m of sql.matchAll(/(?:--\s*([^\n]*)\n)?CREATE TABLE IF NOT EXISTS (\w+) \(([\s\S]*?)\n\);/g)) {
    const cols = m[3].split(/,\s*\n/).map((c) => c.trim()).filter((c) => c && !/^PRIMARY KEY/i.test(c)).map((c) => c.split(/\s+/)[0]);
    tables.push({ name: m[2], columns: cols, ...(m[1] ? { note: m[1].trim() } : {}) });
  }
  return tables;
}

function uiTabs() {
  let html = "";
  try { html = read("public/index.html"); } catch { return []; }
  const nav = html.match(/<nav class="tabs">([\s\S]*?)<\/nav>/);
  if (!nav) return [];
  return [...nav[1].matchAll(/<button id="(\w+)"[^>]*>([^<]+)/g)].map((m) => ({ id: m[1], label: m[2].trim() }));
}

function npmScripts() {
  try { return JSON.parse(read("package.json")).scripts || {}; } catch { return {}; }
}

function workflows(files) {
  return files.filter((f) => /^\.github\/workflows\/.+\.ya?ml$/.test(f.path)).map((f) => {
    const y = read(f.path);
    return { file: f.path, name: (y.match(/^name:\s*(.+)$/m) || [])[1] || f.path, on: [...y.matchAll(/^\s{2}(push|pull_request|workflow_dispatch|schedule):/gm)].map((m) => m[1]) };
  });
}

function tools(files, dekl) {
  return files.filter((f) => /^[^/]+\.mjs$/.test(f.path)).map((f) => {
    const src = read(f.path);
    const usage = [...src.matchAll(/^\/\/\s+(node \S+\.mjs.*)$/gm)].map((m) => m[1].replace(/\s+->.*$/, "").trim());
    return { file: f.path, summary: dekl.fajlok?.[f.path] || headerComment(f.path, src), usage };
  });
}

function loadDekl() {
  try { return JSON.parse(read("architektura.dekl.json")); } catch { return { mappak: {}, fajlok: {}, elvek: [] }; }
}

function build() {
  const files = walk();
  const dekl = loadDekl();
  const hash = createHash("sha256");
  const fileInfo = files.map((f) => {
    const text = TEXT.test(f.path) ? read(f.path) : "";
    if (!f.path.startsWith("data/")) hash.update(f.path + "\0" + text); // a data/ menet kozben valtozik
    return {
      path: f.path, bytes: f.bytes, lines: text ? text.split("\n").length : null,
      leiras: dekl.fajlok?.[f.path] || null,
      // az ideas/NNNN-*.md fajlokat a commit-ideas workflow irja: a leirasuk automatikus
      auto: /^ideas\/\d{4}-.+\.md$/.test(f.path) ? "Jóváhagyott ötlet (a commit-ideas workflow írja)"
        : text && /\.(js|mjs|sql)$/.test(f.path) ? headerComment(f.path, text) || null : null,
    };
  });
  const dirs = [...new Set(files.flatMap((f) => f.path.split("/").slice(0, -1).map((_, i, a) => a.slice(0, i + 1).join("/") + "/")))].sort();
  return {
    cim: dekl.cim || "Architektúra",
    bevezeto: dekl.bevezeto || "",
    elvek: dekl.elvek || [],
    forras_hash: hash.digest("hex").slice(0, 16),
    mappak: ["./", ...dirs].map((d) => ({ path: d, leiras: dekl.mappak?.[d] || null })),
    fajlok: fileInfo,
    api: apiRoutes(files),
    tablak: dbTables(),
    fulek: uiTabs(),
    npm: npmScripts(),
    workflowk: workflows(files),
    eszkozok: tools(files, dekl),
  };
}

function toMarkdown(a) {
  const L = [];
  L.push(`# ${a.cim}`, "", "> Generált összefoglaló agenteknek (`node architektura.mjs`). Előbb ezt olvasd, a kódot csak célzottan.", `> forrás-hash: ${a.forras_hash}`, "");
  if (a.bevezeto) L.push(a.bevezeto, "");
  if (a.elvek.length) { L.push("## Elvek"); for (const e of a.elvek) L.push(`- ${e}`); L.push(""); }
  L.push("## Mappák és fájlok");
  for (const d of a.mappak) {
    L.push(`- **${d.path}**${d.leiras ? " – " + d.leiras : ""}`);
    for (const f of a.fajlok.filter((f) => (d.path === "./" ? !f.path.includes("/") : f.path.startsWith(d.path) && !f.path.slice(d.path.length).includes("/")))) {
      L.push(`  - \`${f.path}\` (${f.lines ?? "?"} sor)${f.leiras || f.auto ? " – " + (f.leiras || f.auto) : ""}`);
    }
  }
  L.push("", "## API-végpontok");
  for (const r of a.api) L.push(`- \`${r.methods.join(",")} ${r.route}\` → \`${r.file}\`${r.actions ? " · action: " + r.actions.join(", ") : ""}`);
  L.push("", "## Adatbázis-táblák (D1)");
  for (const t of a.tablak) L.push(`- **${t.name}**(${t.columns.join(", ")})${t.note ? " – " + t.note : ""}`);
  L.push("", "## Felület fülei", a.fulek.map((t) => `${t.label} (#${t.id})`).join(" · "));
  L.push("", "## Parancsok");
  for (const [k, v] of Object.entries(a.npm)) L.push(`- \`npm run ${k}\` → \`${v}\``);
  for (const w of a.workflowk) L.push(`- workflow **${w.name}** (${w.on.join(", ")}) – \`${w.file}\``);
  L.push("", "## Agent-eszközök");
  for (const t of a.eszkozok) { L.push(`- \`${t.file}\` – ${t.summary}`); for (const u of t.usage) L.push(`  - \`${u}\``); }
  return L.join("\n") + "\n";
}

function check() {
  const a = build();
  const dekl = loadDekl();
  const gond = [];
  for (const f of a.fajlok) if (!f.leiras && !f.auto) gond.push(`Nincs leírása: ${f.path}`);
  const paths = new Set(a.fajlok.map((f) => f.path)), dirs = new Set(a.mappak.map((d) => d.path));
  for (const p of Object.keys(dekl.fajlok || {})) if (!paths.has(p)) gond.push(`A deklarációban van, a kódban nincs: ${p}`);
  for (const p of Object.keys(dekl.mappak || {})) if (!dirs.has(p)) gond.push(`Nem létező mappa a deklarációban: ${p}`);
  for (const d of a.mappak) if (!d.leiras) gond.push(`Mappának nincs leírása: ${d.path}`);
  let old = null;
  try { old = JSON.parse(read("data/architektura.json")).forras_hash; } catch {}
  if (old !== a.forras_hash) gond.push("data/architektura.json elavult: futtasd: node architektura.mjs");
  console.log(gond.length ? gond.map((g) => "- " + g).join("\n") : "Rendben: a deklaráció és a kód egyezik, az összefoglaló friss.");
  process.exit(gond.length ? 1 : 0);
}

function search(word) {
  if (!word) { console.log("Használat: node architektura.mjs keres <szó>"); process.exit(1); }
  const a = build();
  const rx = new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const hits = [];
  for (const r of a.api) if (rx.test(r.route) || (r.actions || []).some((x) => rx.test(x))) hits.push(`végpont  ${r.methods.join(",")} ${r.route} → ${r.file}`);
  for (const t of a.tablak) if (rx.test(t.name) || t.columns.some((c) => rx.test(c))) hits.push(`tábla    ${t.name}(${t.columns.join(", ")})`);
  for (const f of a.fajlok) {
    if (f.lines === null) continue;
    const lines = read(f.path).split("\n");
    let n = 0;
    lines.forEach((l, i) => { if (rx.test(l) && n++ < 5) hits.push(`${f.path}:${i + 1}  ${l.trim().slice(0, 110)}`); });
    if (n > 5) hits.push(`${f.path}  … még ${n - 5} találat`);
  }
  console.log(hits.length ? hits.join("\n") : "Nincs találat.");
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === "ellenoriz") check();
else if (cmd === "keres") search(arg);
else {
  const a = build();
  mkdirSync(join(ROOT, "data"), { recursive: true });
  writeFileSync(join(ROOT, "data/architektura.json"), JSON.stringify(a, null, 2) + "\n");
  writeFileSync(join(ROOT, "ARCHITEKTURA.md"), toMarkdown(a));
  console.log(`Kész: ${a.fajlok.length} fájl, ${a.api.length} végpont, ${a.tablak.length} tábla -> data/architektura.json, ARCHITEKTURA.md`);
}
