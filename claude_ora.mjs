// Claude fejlesztesi oraja. Claude maga inditja es allitja le, amikor ezen az appon dolgozik.
// Az adat a data/claude_orak.json fajlban van; a git-tel egyutt kerul ki, es az Orak ful mutatja.
// Belepes nem kell hozza: nem az eles oldalra ir, hanem a repoba.
//   node claude_ora.mjs start "mit csinal"
//   node claude_ora.mjs stop  "mit csinalt (nem kotelezo)"
//   node claude_ora.mjs allapot
// Tokenek (nem kotelezo): start ... --token <N> es stop ... --token <N>, ahol N a beszelgetes eddigi
// osszes tokenje (Gabor gepen: python C:/Muhely/muhely.py ugynok munkamenet ma). A kulonbseg a munka tokenje.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const file = fileURLToPath(new URL("data/claude_orak.json", import.meta.url));
let data;
try { data = JSON.parse(readFileSync(file, "utf8")); } catch { data = { munkamenetek: [] }; }
const open = data.munkamenetek.find((s) => !s.veg);
const args = process.argv.slice(2);
const ti = args.indexOf("--token");
const token = ti >= 0 ? Number(String(args[ti + 1] || "").replace(/\D/g, "")) || null : null;
if (ti >= 0) args.splice(ti, 2);
const [cmd, note = ""] = args;
const now = new Date().toISOString();

function save() {
  mkdirSync(fileURLToPath(new URL("data/", import.meta.url)), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}
function mins(a, b) { return Math.round((new Date(b) - new Date(a)) / 60000); }

if (cmd === "start") {
  if (open) { console.log(`Mar fut (${open.kezdet} ota): ${open.megjegyzes}`); process.exit(0); }
  const uj = { kezdet: now, veg: null, megjegyzes: note.trim().slice(0, 500) };
  if (token) uj.token_kezdet = token;
  data.munkamenetek.push(uj);
  save(); console.log("Claude oraja elindult.");
} else if (cmd === "stop") {
  if (!open) { console.log("Nincs futo munkamenet."); process.exit(0); }
  open.veg = now;
  if (note.trim()) open.megjegyzes = note.trim().slice(0, 500);
  let tok = "";
  if (token) {
    open.token_veg = token;
    if (open.token_kezdet && token >= open.token_kezdet) {
      open.tokenek = token - open.token_kezdet;
      tok = `, ${open.tokenek.toLocaleString("hu-HU")} token`;
    }
  }
  save(); console.log(`Claude oraja leallt: ${mins(open.kezdet, now)} perc${tok}.`);
  // a token-elszamolas (terv / fejlesztes, az elejetol) frissitese a munkamenet-naplokbol
  try { await import("./token_elszamolas.mjs"); } catch (e) { console.warn("token-elszamolas kimaradt:", e.message); }
} else if (cmd === "allapot") {
  console.log(open ? `Fut ${mins(open.kezdet, now)} perce: ${open.megjegyzes}` : "All.");
} else {
  console.log('Hasznalat: node claude_ora.mjs start "mit" | stop ["mit"] | allapot'); process.exit(1);
}
