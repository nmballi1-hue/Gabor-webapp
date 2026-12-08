// Claude fejlesztesi oraja. Claude maga inditja es allitja le, amikor ezen az appon dolgozik.
// Az adat a data/claude_orak.json fajlban van; a git-tel egyutt kerul ki, es az Orak ful mutatja.
// Belepes nem kell hozza: nem az eles oldalra ir, hanem a repoba.
//   node claude_ora.mjs start "mit csinal"
//   node claude_ora.mjs stop  "mit csinalt (nem kotelezo)"
//   node claude_ora.mjs allapot
// Tokenek (nem kotelezo): start ... --token <N> es stop ... --token <N>, ahol N a beszelgetes eddigi
// osszes tokenje (Gabor gepen: python C:/Muhely/muhely.py ugynok munkamenet ma). A kulonbseg a munka tokenje.
// Usage (nem kotelezo): --usage <5 oras %>/<heti %>, pl. --usage 38/30 - a Claude-app Usage kartyajanak szazaleka
// (a Pro-elofizetes 5 oras es heti limitje); startkor es stopkor is, igy latszik, mennyit vitt el a kor.
// Tobbletkeret (nem kotelezo): --extra <EUR>, pl. --extra 3.68 - a Pro limit feletti fizetos keret (Usage credits) eddigi
// osszege; a data/tobbletkeret.json idosoraba kerul (a token_elszamolas.mjs ebbol szamolja a mert penzt).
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
const ui = args.indexOf("--usage");
const um = ui >= 0 ? /^(\d{1,3})\/(\d{1,3})$/.exec(String(args[ui + 1] || "").trim()) : null;
const usage = um ? { ot_ora: Number(um[1]), heti: Number(um[2]), ido: new Date().toISOString() } : null;
if (ui >= 0) args.splice(ui, 2);
const ei = args.indexOf("--extra");
const extra = ei >= 0 ? Number(String(args[ei + 1] || "").replace(",", ".")) : NaN;
if (ei >= 0) args.splice(ei, 2);
if (Number.isFinite(extra)) {
  const tf = fileURLToPath(new URL("data/tobbletkeret.json", import.meta.url));
  let t; try { t = JSON.parse(readFileSync(tf, "utf8")); } catch { t = { penznem: "EUR", kezdet: new Date().toISOString(), sor: [] }; }
  const sor = { ido: new Date().toISOString(), eur: extra };
  if (usage) { sor.ot_ora = usage.ot_ora; sor.heti = usage.heti; }
  t.sor.push(sor); writeFileSync(tf, JSON.stringify(t, null, 2) + "\n");
  console.log(`Tobbletkeret rogzitve: ${extra} EUR.`);
}
const [cmd, note = ""] = args;
const now = new Date().toISOString();

function save() {
  mkdirSync(fileURLToPath(new URL("data/", import.meta.url)), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}
function mins(a, b) { return Math.round((new Date(b) - new Date(a)) / 60000); }

if (cmd === "start") {
  if (open) {
    if (usage && !open.usage_kezdet) { open.usage_kezdet = usage; save(); console.log("A futo korhoz rogzitve a kezdo usage."); }
    else console.log(`Mar fut (${open.kezdet} ota): ${open.megjegyzes}`);
    process.exit(0);
  }
  const uj = { kezdet: now, veg: null, megjegyzes: note.trim().slice(0, 500) };
  if (token) uj.token_kezdet = token;
  if (usage) uj.usage_kezdet = usage;
  if (Number.isFinite(extra)) uj.extra_kezdet = extra;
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
  if (Number.isFinite(extra)) {
    open.extra_veg = extra;
    if (Number.isFinite(open.extra_kezdet)) { open.extra_eur = Math.round((extra - open.extra_kezdet) * 100) / 100; tok += `, tobbletkeret +${open.extra_eur} EUR`; }
  }
  if (usage) {
    open.usage_veg = usage;
    if (open.usage_kezdet) open.usage_heti_valtozas = usage.heti - open.usage_kezdet.heti;
    tok += `, usage: 5 oras ${usage.ot_ora}%, heti ${usage.heti}%` + (open.usage_kezdet ? ` (heti +${usage.heti - open.usage_kezdet.heti} pont)` : "");
  }
  save(); console.log(`Claude oraja leallt: ${mins(open.kezdet, now)} perc${tok}.`);
  // a token-elszamolas (terv / fejlesztes, az elejetol) frissitese a munkamenet-naplokbol
  try { await import("./token_elszamolas.mjs"); } catch (e) { console.warn("token-elszamolas kimaradt:", e.message); }
  // az Eszkozok nezet-moduljainak adata (Muhely + repo)
  try { await import("./eszkozok_adat.mjs"); } catch (e) { console.warn("eszkozok-adat kimaradt:", e.message); }
} else if (cmd === "allapot") {
  console.log(open ? `Fut ${mins(open.kezdet, now)} perce: ${open.megjegyzes}` : "All.");
} else {
  console.log('Hasznalat: node claude_ora.mjs start "mit" | stop ["mit"] | allapot'); process.exit(1);
}
