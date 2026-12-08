// Token-elszamolas: Gabor Claude-janak tokenjei es lepesei ezen a webappon, terv es fejlesztes szerint, az elejetol.
// Forras: a gep Claude-munkamenet-naploi (~/.claude/projects/*/*.jsonl), a szakaszok: data/token_fazisok.json.
// Kimenet: data/token_elszamolas.json (az Orak ful mutatja, a deployjal frissul). A claude_ora.mjs stop is futtatja.
// Hasznalat: node token_elszamolas.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

const ITT = new URL(".", import.meta.url);
const fazisok = JSON.parse(readFileSync(new URL("data/token_fazisok.json", ITT), "utf8")).fazisok;
const KULCS = ["input_tokens", "output_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"];
const TZ = "Europe/Budapest";
const nap = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
function hetfo(ymd) {
  const d = new Date(ymd + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

// penz: a tobbletkeret mert (data/tobbletkeret.json), az API-ar es a Pro aranyos resze becsult (data/penz_beallitas.json)
const beall = JSON.parse(readFileSync(new URL("data/penz_beallitas.json", ITT), "utf8"));
const tobblet = JSON.parse(readFileSync(new URL("data/tobbletkeret.json", ITT), "utf8"));
function apiUsd(model, u) {
  const a = beall.api_ar_usd_per_millio[model] || beall.api_ar_usd_per_millio.alap;
  return ((u.input_tokens || 0) * a.input + (u.output_tokens || 0) * a.output
    + (u.cache_creation_input_tokens || 0) * a.cache_iras + (u.cache_read_input_tokens || 0) * a.cache_olvasas) / 1e6;
}

// a munkamenet naplofajlja az azonosito eleje alapjan (barmelyik projektmappaban)
const projektek = join(homedir(), ".claude", "projects");
function naplo(azon) {
  for (const p of existsSync(projektek) ? readdirSync(projektek) : []) {
    const f = readdirSync(join(projektek, p)).find((x) => x.startsWith(azon) && x.endsWith(".jsonl"));
    if (f) return join(projektek, p, f);
  }
  return null;
}

// egy lepes = egy modellvalasz (azonos message.id egyszer szamit), tokenek = minden feldolgozott token
const lepesCache = {};
function lepesek(azon) {
  if (lepesCache[azon]) return lepesCache[azon];
  const f = naplo(azon), latott = new Set(), ki = [];
  if (f) for (const sor of readFileSync(f, "utf8").split("\n")) {
    if (!sor.includes('"usage"')) continue;
    let x; try { x = JSON.parse(sor); } catch { continue; }
    const m = x.message || {}, u = m.usage;
    if (x.type !== "assistant" || !u || latott.has(m.id)) continue;
    latott.add(m.id);
    ki.push({ ido: x.timestamp, tokenek: KULCS.reduce((s, k) => s + (u[k] || 0), 0), kimenet: u.output_tokens || 0, usd: apiUsd(m.model, u) });
  }
  return (lepesCache[azon] = { f, ki });
}

const ures = () => ({ lepesek: 0, tokenek: 0, kimenet: 0, api_usd: 0 });
const add = (a, l) => { a.lepesek += 1; a.tokenek += l.tokenek; a.kimenet += l.kimenet; a.api_usd += l.usd; };
const osszesen = { terv: ures(), fejlesztes: ures() }, hetek = {}, napok = {};
const ki = fazisok.map((fz) => {
  const { f, ki: l } = lepesek(fz.munkamenet), o = ures();
  let elso = null, utolso = null;
  for (const s of l) {
    if (s.ido < fz.kezdet || (fz.veg && s.ido >= fz.veg)) continue;
    add(o, s); add(osszesen[fz.tipus], s);
    const n = nap(s.ido), h = hetfo(n);
    hetek[h] ||= { terv: ures(), fejlesztes: ures() }; add(hetek[h][fz.tipus], s);
    napok[n] ||= ures(); add(napok[n], s);
    elso ||= s.ido; utolso = s.ido;
  }
  if (!f) console.warn(`nincs naplo: ${fz.munkamenet} (${fz.kod})`);
  return { ...fz, ...o, elso, utolso };
});

const kerek = (x) => Math.round(x * 100) / 100;
for (const a of [osszesen.terv, osszesen.fejlesztes, ...ki, ...Object.values(napok), ...Object.values(hetek).flatMap((h) => [h.terv, h.fejlesztes])]) a.api_usd = kerek(a.api_usd);
// pénz: mért (többletkeret) és becsült (API-ár, Pro arányos része) külön
const tsor = tobblet.sor || [], tutolso = tsor[tsor.length - 1] || null;
const elsoNap = fazisok.reduce((a, f) => (f.kezdet < a ? f.kezdet : a), fazisok[0].kezdet);
const napokSzama = Math.max(1, Math.ceil((Date.now() - new Date(elsoNap)) / 86400000));
const apiUsdOssz = kerek(osszesen.terv.api_usd + osszesen.fejlesztes.api_usd);
const penz = {
  penznem: "EUR",
  merve: { tobbletkeret_eur: tutolso ? Number(tutolso.eur) : 0, tobbletkeret_kezdet: tobblet.kezdet || null,
    leolvasva: tutolso && tutolso.ido, idosor: tsor.map(({ ido, eur }) => ({ ido, eur })) },
  becsult: { api_usd: apiUsdOssz, api_eur: kerek(apiUsdOssz * beall.usd_eur), usd_eur: beall.usd_eur,
    pro_aranyos_eur: kerek(beall.pro_havidij_eur / 30 * napokSzama), pro_havidij_eur: beall.pro_havidij_eur, pro_napok: napokSzama },
};
penz.osszesen_eur = kerek(penz.merve.tobbletkeret_eur + penz.becsult.pro_aranyos_eur); // amit ténylegesen fizetünk: többletkeret (mért) + Pro arányos (becsült)
const ma = nap(new Date().toISOString());
const eredmeny = { _mi: "generalt: node token_elszamolas.mjs (kezzel ne szerkeszd)", frissitve: new Date().toISOString(), osszesen, ma: { nap: ma, ...(napok[ma] || ures()) }, penz, fazisok: ki, hetek, napok };
writeFileSync(new URL("data/token_elszamolas.json", ITT), JSON.stringify(eredmeny, null, 2) + "\n");
const n = (x) => x.toLocaleString("hu-HU");
console.log(`terv: ${n(osszesen.terv.tokenek)} token, ${osszesen.terv.lepesek} lepes | fejlesztes: ${n(osszesen.fejlesztes.tokenek)} token, ${osszesen.fejlesztes.lepesek} lepes`);
console.log(`ma (${ma}): ${n(eredmeny.ma.tokenek)} token, ${eredmeny.ma.lepesek} lepes | penz: tobbletkeret ${penz.merve.tobbletkeret_eur} EUR (mert) + Pro aranyos ${penz.becsult.pro_aranyos_eur} EUR (becsult) = ${penz.osszesen_eur} EUR; API-ar becsles ${apiUsdOssz} USD`);
