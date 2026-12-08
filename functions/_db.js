// Creates tables on first use, so no separate DB setup step is needed
import { TABLAK as DD_TABLAK, OSZLOP_POTLAS } from "./_dd_sema.js"; // Double-Double: generalt (node dd_gen.mjs), ne masold ide
let ready = false;

export async function ensureSchema(db) {
  if (ready) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS ideas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')))`),
    db.prepare("CREATE INDEX IF NOT EXISTS ideas_created ON ideas (created_at DESC)"),
    db.prepare(`CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS vallalas (
      user TEXT NOT NULL,
      het TEXT NOT NULL,
      orak REAL NOT NULL,
      modositva TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user, het))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS munkamenet (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user TEXT NOT NULL,
      het TEXT NOT NULL,
      kezdet TEXT NOT NULL,
      veg TEXT,
      megjegyzes TEXT NOT NULL DEFAULT '')`),
    db.prepare("CREATE INDEX IF NOT EXISTS munkamenet_het ON munkamenet (het, user)"),
    db.prepare(`CREATE TABLE IF NOT EXISTS approvals (
      idea_id INTEGER NOT NULL,
      user TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (idea_id, user))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS idea_commits (
      idea_id INTEGER PRIMARY KEY,
      sha TEXT NOT NULL,
      path TEXT NOT NULL,
      committed_at TEXT NOT NULL DEFAULT (datetime('now')))`),
    ...DD_TABLAK.map((ddl) => db.prepare(ddl)),
    // Double-Double "Chat All": a kozos beszelgetes (2 human + az agentek). Meg nem a generalt semabol:
    // a Muhely double.json "kommunikacio" kibontasakor kerul at a dd/sema.json-ba.
    db.prepare(`CREATE TABLE IF NOT EXISTS dd_chat (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lanc_id TEXT,
      ki TEXT NOT NULL,
      szoveg TEXT NOT NULL,
      ido TEXT NOT NULL DEFAULT (datetime('now')))`),
    // Browser agent (Web search modul, DD-2026-12-07-02): a keresesek es a push-feliratkozasok. A dd_chat-hoz
    // hasonloan meg nem a generalt semaban; a Muhely double.json eszkozok.web_search a deklaracio.
    db.prepare(`CREATE TABLE IF NOT EXISTS dd_kereses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lanc_id TEXT,
      ki TEXT NOT NULL,
      kerdes TEXT NOT NULL,
      forrasok TEXT,
      modell TEXT NOT NULL DEFAULT 'haiku' CHECK (modell IN ('haiku', 'sonnet')),
      allapot TEXT NOT NULL DEFAULT 'var' CHECK (allapot IN ('var', 'fut', 'kesz', 'hiba')),
      eredmeny TEXT,
      linkek TEXT,
      agent TEXT,
      ido TEXT NOT NULL DEFAULT (datetime('now')),
      kesz_ido TEXT)`),
    // a szerver sajat kulcsai (pl. a Web Push VAPID-kulcspar, ha nincs Cloudflare-titokban) - csak a szerver olvassa
    db.prepare(`CREATE TABLE IF NOT EXISTS dd_kulcs (nev TEXT PRIMARY KEY, ertek TEXT NOT NULL, ido TEXT NOT NULL DEFAULT (datetime('now')))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS dd_push (
      endpoint TEXT PRIMARY KEY,
      ki TEXT NOT NULL,
      p256dh TEXT,
      auth TEXT,
      ido TEXT NOT NULL DEFAULT (datetime('now')))`),
  ]);
  await oszlopokPotlasa(db);
  ready = true;
}

// A generalt semaban uj (nullable vagy alapertekes) oszlop a mar letezo D1-tablaba ALTER-rel kerul be
// (pl. dd_lepes.eredet, sema 5). A lista a _dd_sema.js OSZLOP_POTLAS-a; kezzel ide ne irj oszlopot.
async function oszlopokPotlasa(db) {
  const tablak = Object.keys(OSZLOP_POTLAS);
  const info = await db.batch(tablak.map((t) => db.prepare(`PRAGMA table_info(${t})`)));
  const alter = [];
  tablak.forEach((t, i) => {
    const van = new Set(info[i].results.map((c) => c.name));
    for (const [nev, def] of OSZLOP_POTLAS[t]) if (!van.has(nev)) alter.push(db.prepare(`ALTER TABLE ${t} ADD COLUMN ${def}`));
  });
  if (alter.length) await db.batch(alter);
}
