// Downloads today's Tesco prices from the GVH Árfigyelő (arfigyelo.gvh.hu) and writes them as XML.
// Usage: node scripts/tesco-prices.mjs public/tesco-arak.xml
import { writeFileSync } from "node:fs";

const API = process.env.ARFIGYELO_API || "https://arfigyelo.gvh.hu/api";
const OUT = process.argv[2] || "public/tesco-arak.xml";
const LIMIT = 100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path, params = {}) {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return await res.json();
    } catch (err) {
      if (attempt >= 3) throw err;
      await sleep(2000 * attempt);
    }
  }
}

const esc = (s) =>
  String(s ?? "").trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Leaf categories with their readable path ("Tejtermék, sajt, tojás / Tej / ...")
function leaves(nodes, trail = []) {
  return nodes.flatMap((n) => {
    const t = [...trail, n.name.trim()];
    return n.categoryNodes?.length ? leaves(n.categoryNodes, t) : [{ id: n.id, name: t.join(" / ") }];
  });
}

const { chainStores } = await get("/chain-stores");
const tesco = chainStores.find((c) => c.name.toLowerCase() === "tesco");
if (!tesco) throw new Error("Tesco is missing from the chain store list");

const { categories } = await get("/categories");
const cats = leaves(categories);
const seen = new Set();
const rows = [];

for (const cat of cats) {
  for (let offset = 0, count = 1; offset < count; offset += LIMIT) {
    const data = await get(`/products-by-category/${cat.id}`, { limit: LIMIT, offset });
    count = data.count ?? 0;
    for (const p of data.products ?? []) {
      const t = p.pricesOfChainStores?.find((c) => c.id === tesco.uuid);
      if (!t || seen.has(p.id)) continue;
      seen.add(p.id);
      rows.push({ cat: cat.name, p, t });
    }
    await sleep(150); // be gentle with the public service
  }
}

if (rows.length === 0) throw new Error("No Tesco products found");

const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Budapest" }).format(new Date());
const label = { NORMAL: "normal", DISCOUNTED: "akcios", LOYALTY: "husegkartyas" };
const lines = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  `<tesco-arak datum="${today}" forras="GVH Árfigyelő (arfigyelo.gvh.hu)" termekek="${rows.length}">`,
];
for (const { cat, p, t } of rows) {
  lines.push(`  <termek ean="${esc(p.id)}" kategoria="${esc(cat)}" mindenhol-azonos-ar="${t.priceSameEverywhere !== false}">`);
  lines.push(`    <nev>${esc(p.name)}</nev>`);
  lines.push(`    <kiszereles egyseg="${esc(p.unit)}">${esc(p.packaging)}</kiszereles>`);
  for (const pr of t.prices ?? []) {
    const type = label[pr.type] || String(pr.type).toLowerCase();
    lines.push(`    <ar tipus="${esc(type)}" egysegar="${pr.unitAmount ?? ""}">${pr.amount}</ar>`);
  }
  lines.push(`    <legalacsonyabb>${t.productMinAmount ?? ""}</legalacsonyabb>`);
  lines.push("  </termek>");
}
lines.push("</tesco-arak>", "");
writeFileSync(OUT, lines.join("\n"));
console.log(`${rows.length} Tesco products from ${cats.length} categories -> ${OUT}`);
