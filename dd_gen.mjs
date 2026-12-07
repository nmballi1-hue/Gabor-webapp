// Double-Double generator: a vezerlesi lanc semajabol general.
//   node dd_gen.mjs export [forras]  -> dd/sema.json a Muhely deklaraciojabol
//                                      (alap: C:/Muhely/domain/double.json -> vezerlesi_lanc/semak; csak Gabor gepen van meg)
//   node dd_gen.mjs                  -> dd/sema.json-bol: functions/_dd_sema.js, functions/_dd_tipusok.ts, dd/schema.sql,
//                                      dd/minta_lanc.sql (a semak/minta_lanc beirasa; csak helyben: npm run dd:minta:local)
//   node dd_gen.mjs proba            -> a sema ellenorzese + a generalt fajlok naprakeszek-e (1-es kilepokod, ha nem)
// A generalt fajlokat ne szerkeszd kezzel: a semat modositsd, aztan futtasd ujra.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const SEMA = here("dd/sema.json");
const KIMENETEK = {
  js: here("functions/_dd_sema.js"),
  ts: here("functions/_dd_tipusok.ts"),
  sql: here("dd/schema.sql"),
  minta: here("dd/minta_lanc.sql"),
};
const FEJ = "GENERALT a dd/sema.json-bol (node dd_gen.mjs) - ne szerkeszd kezzel.";

// ---- tipus-jeloles: <tipus>[(arg)][!][ pk][ autoincrement][ =alap]
function tipus(s) {
  const m = String(s).trim().match(/^(\w+)(?:\(([^)]*)\))?(!)?(.*)$/);
  if (!m) throw new Error(`Ertelmezhetetlen tipus: ${s}`);
  const rest = m[4] || "";
  const def = rest.match(/=\s*(\S+)/);
  return {
    t: m[1],
    arg: m[2] ?? null,
    kotelezo: Boolean(m[3]),
    pk: /\bpk\b/.test(rest),
    auto: /\bautoincrement\b/.test(rest),
    alap: def ? def[1] : null,
  };
}

function betolt() {
  const s = JSON.parse(readFileSync(SEMA, "utf8"));
  if (!s.semak?.tipusok?.entitasok) throw new Error("dd/sema.json: hianyzik a semak/tipusok/entitasok");
  return s;
}

function entitasok(s) {
  const out = [];
  for (const [nev, e] of Object.entries(s.semak.tipusok.entitasok)) {
    const mezok = Object.entries(e.mezok).map(([m, t]) => ({ nev: m, ...tipus(t) }));
    out.push({ nev, tabla: e.tabla, pk: e.pk || null, egyedi: e.egyedi || [], indexek: e.indexek || [], mezok });
  }
  return out;
}

function pkMezo(ents, nev) {
  const e = ents.find((x) => x.nev === nev);
  if (!e) throw new Error(`ref(${nev}): nincs ilyen entitas`);
  const pk = e.mezok.find((m) => m.pk);
  if (!pk) throw new Error(`ref(${nev}): az entitasnak nincs egymezos pk-ja`);
  return { e, pk };
}

const sqlStr = (v) => `'${String(v).replace(/'/g, "''")}'`;

function sqlOszlop(ents, m) {
  if (m.pk && m.auto) return `${m.nev} INTEGER PRIMARY KEY AUTOINCREMENT`;
  let typ, extra = "";
  switch (m.t) {
    case "text": case "ts": case "json": case "enum": typ = "TEXT"; break;
    case "int": case "bool": typ = "INTEGER"; break;
    case "ref": {
      const { e, pk } = pkMezo(ents, m.arg);
      typ = pk.t === "int" ? "INTEGER" : "TEXT";
      extra = ` REFERENCES ${e.tabla}(${pk.nev})`;
      break;
    }
    default: throw new Error(`Ismeretlen tipus: ${m.t} (${m.nev})`);
  }
  let s = `${m.nev} ${typ}`;
  if (m.pk) s += " PRIMARY KEY";
  if (m.kotelezo) s += " NOT NULL";
  if (m.alap !== null) s += ` DEFAULT ${m.t === "int" || m.t === "bool" ? Number(m.alap) : sqlStr(m.alap)}`;
  else if (m.t === "ts" && m.kotelezo) s += " DEFAULT (datetime('now'))";
  if (m.t === "enum") s += ` CHECK (${m.nev} IN (${m.arg.split("|").map(sqlStr).join(", ")}))`;
  if (m.t === "bool") s += ` CHECK (${m.nev} IN (0, 1))`;
  return s + extra;
}

function ddl(ents) {
  const out = [];
  for (const e of ents) {
    const sorok = e.mezok.map((m) => "  " + sqlOszlop(ents, m));
    if (e.pk) sorok.push(`  PRIMARY KEY (${e.pk.join(", ")})`);
    for (const u of e.egyedi) sorok.push(`  UNIQUE (${u.join(", ")})`);
    out.push(`CREATE TABLE IF NOT EXISTS ${e.tabla} (\n${sorok.join(",\n")})`);
    for (const ix of e.indexek) out.push(`CREATE INDEX IF NOT EXISTS ${e.tabla}_${ix.join("_")} ON ${e.tabla} (${ix.join(", ")})`);
  }
  return out;
}

// Hianyzo oszlopok potlasa a mar letezo tablakban (CREATE TABLE IF NOT EXISTS nem bovit): ALTER TABLE ADD COLUMN.
// Csak az adhato hozza, ami SQLite-ban ALTER-rel megy: nem pk, es nullable vagy allando alapertekkel kotelezo.
function oszlopPotlas(ents) {
  const out = {};
  for (const e of ents) {
    const lista = e.mezok
      .filter((m) => !m.pk && !(e.pk || []).includes(m.nev) && (!m.kotelezo || m.alap !== null))
      .map((m) => [m.nev, sqlOszlop(ents, m)]);
    if (lista.length) out[e.tabla] = lista;
  }
  return out;
}

function tsTipus(ents, m) {
  let t;
  switch (m.t) {
    case "text": case "ts": t = "string"; break;
    case "int": t = "number"; break;
    case "bool": t = "boolean"; break;
    case "json": t = m.arg || "unknown"; break;
    case "enum": t = m.arg.split("|").map((v) => JSON.stringify(v)).join(" | "); break;
    case "ref": t = pkMezo(ents, m.arg).pk.t === "int" ? "number" : "string"; break;
    default: throw new Error(`Ismeretlen tipus: ${m.t}`);
  }
  return m.kotelezo || m.pk ? t : `${t} | null`;
}

const Nagy = (s) => "Dd" + s.split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join("");

// ---- minta lanc: a semak/minta_lanc -> INSERT OR IGNORE (ujrafuttathato, a mar futo lancot nem irja felul)
// A stadiumok alap szereppara a semak/stadium/mezok/szerepek szerint (a minta felulirhatja: stadiumok.<kod>.szerepek).
const STADIUMOK = ["tervezes", "beallitas", "fejlesztes"];
const BETU = { tervezes: "T", beallitas: "B", fejlesztes: "F" };
const ALAP_SZEREPEK = {
  tervezes: { ir: "orchestrator", reflektal: "builder" },
  beallitas: { ir: "orchestrator", reflektal: "builder" },
  fejlesztes: { ir: "builder", reflektal: "orchestrator" },
};
const KIMENET_FAJTA = { tervezes: "terv", beallitas: "terv_json", fejlesztes: "kod" };

function mintaSql(s) {
  const m = s.semak.minta_lanc;
  if (!m) return "";
  const v = (x) => (x === null || x === undefined ? "NULL" : typeof x === "number" ? String(x) : sqlStr(x));
  const sor = (tabla, obj) =>
    `INSERT OR IGNORE INTO ${tabla} (${Object.keys(obj).join(", ")})\n  VALUES (${Object.values(obj).map(v).join(", ")});`;
  const ki = [`-- ${FEJ}`, `-- A minta lanc (semak/minta_lanc): ${m.id} "${m.cim}". Csak helyi D1-be: npm run dd:minta:local`, ""];
  ki.push(sor("dd_lanc", { id: m.id, cim: m.cim, cel: m.cel, letrehozta: m.letrehozta, sema_verzio: s.valtozat }));
  const szerepek = {};
  for (const kod of STADIUMOK) {
    szerepek[kod] = { ...ALAP_SZEREPEK[kod], ...(m.stadiumok?.[kod]?.szerepek || {}) };
    ki.push(sor("dd_stadium", { lanc_id: m.id, kod, ir: szerepek[kod].ir, reflektal: szerepek[kod].reflektal, kimenet_fajta: KIMENET_FAJTA[kod] }));
  }
  for (const kod of STADIUMOK) {
    const lepesek = m[`${kod}_lepesei`] || [];
    const id = (n) => `${m.id}/${BETU[kod]}${n}`;
    for (const l of lepesek) {
      ki.push(sor("dd_lepes", {
        id: id(l.sorszam),
        lanc_id: m.id,
        stadium: kod,
        sorszam: l.sorszam,
        cim: l.cim,
        mit: l.mit ?? l.cim,
        hol: l.hol ?? "C:/Metriarch/gabor_webapp",
        osszefugges: l.osszefugges ?? null,
        kesz_ha: l.kesz_ha ?? "a proba RENDBEN, a valtozas commitolva",
        proba: l.proba ?? null,
        vegrehajto: l.vegrehajto ?? `agent:${szerepek[kod].ir}`,
        var_ra: JSON.stringify((l.var_ra || []).map(id)),
      }));
    }
  }
  return ki.join("\n") + "\n";
}

function general(s) {
  const ents = entitasok(s);
  const tablak = ddl(ents);
  const enumok = {}, kotelezo = {};
  for (const e of ents) {
    enumok[e.nev] = {};
    for (const m of e.mezok) if (m.t === "enum") enumok[e.nev][m.nev] = m.arg.split("|");
    kotelezo[e.nev] = e.mezok.filter((m) => m.kotelezo && m.alap === null && !(m.t === "ts") && !m.auto).map((m) => m.nev);
  }
  const triggerek = {};
  for (const t of s.semak.trigger.katalogus) {
    const { kod, ...rest } = t;
    triggerek[kod] = rest;
  }
  const felhasznalok = Object.fromEntries(
    Object.entries(s.semak.jogosultsag?.felhasznalok || {}).filter(([k]) => !k.startsWith("_"))
  );
  const mp = Number(String(s.semak.agent_api?.lekerdezes_gyakorisag || "10").match(/\d+/)?.[0] || 10);

  const js = `// ${FEJ}
export const SEMA_VERZIO = ${JSON.stringify(s.valtozat)};
export const TABLAK = ${JSON.stringify(tablak, null, 2)};
export const ENUMOK = ${JSON.stringify(enumok, null, 2)};
export const KOTELEZO = ${JSON.stringify(kotelezo, null, 2)};
export const TRIGGEREK = ${JSON.stringify(triggerek, null, 2)};
export const FELHASZNALOK = ${JSON.stringify(felhasznalok, null, 2)};
// tabla -> [[oszlop, ALTER-hez valo oszlop-DDL]]: a _db.js potolja, ami a regi tablabol hianyzik
export const OSZLOP_POTLAS = ${JSON.stringify(oszlopPotlas(ents), null, 2)};
export const AGENT_LEKERDEZES_MP = ${mp};
export const STADIUMOK = ${JSON.stringify(STADIUMOK)};
export const STADIUM_BETU = ${JSON.stringify(BETU)};
export const ALAP_SZEREPEK = ${JSON.stringify(ALAP_SZEREPEK, null, 2)};
export const KIMENET_FAJTA = ${JSON.stringify(KIMENET_FAJTA)};
`;

  let ts = `// ${FEJ}\n// Csak tipusok: futaskor nem csinal semmit.\n\n`;
  ts += `export type Resztvevo = "dani" | "gabor";\n`;
  ts += `export type TriggerKod = ${Object.keys(triggerek).map((k) => JSON.stringify(k)).join(" | ")};\n\n`;
  for (const e of ents) {
    ts += `export interface ${Nagy(e.nev)} {\n`;
    for (const m of e.mezok) ts += `  ${m.nev}: ${tsTipus(ents, m)};\n`;
    ts += `}\n\n`;
  }

  const sql = `-- ${FEJ}\n-- Sema-valtozat: ${s.valtozat}\n\n` + tablak.map((t) => t + ";").join("\n\n") + "\n";
  return { js, ts, sql, minta: mintaSql(s), ents, triggerek };
}

function ellenoriz(s) {
  const gond = [];
  const { ents, triggerek } = general(s);
  const nevek = new Set(ents.map((e) => e.nev));
  for (const e of ents) {
    if (!e.tabla?.startsWith("dd_")) gond.push(`${e.nev}: a tabla neve dd_-vel kezdodjon`);
    if (!e.pk && !e.mezok.some((m) => m.pk)) gond.push(`${e.nev}: nincs pk`);
    for (const m of e.mezok) {
      if (m.t === "ref" && !nevek.has(m.arg)) gond.push(`${e.nev}.${m.nev}: ref(${m.arg}) nem letezik`);
      if (m.t === "enum" && m.alap !== null && !m.arg.split("|").includes(m.alap)) gond.push(`${e.nev}.${m.nev}: az alap (${m.alap}) nincs az enumban`);
    }
    for (const lista of [...e.egyedi, ...e.indexek, ...(e.pk ? [e.pk] : [])])
      for (const m of lista) if (!e.mezok.some((x) => x.nev === m)) gond.push(`${e.nev}: ismeretlen mezo a kulcsban/indexben: ${m}`);
  }
  const m = s.semak.minta_lanc;
  if (m) {
    for (const kod of STADIUMOK) {
      const sz = new Set((m[`${kod}_lepesei`] || []).map((l) => l.sorszam));
      for (const l of m[`${kod}_lepesei`] || [])
        for (const r of l.var_ra || []) if (!sz.has(r) || r === l.sorszam) gond.push(`minta_lanc ${kod} ${l.sorszam}: var_ra ${r} nem letezo lepes`);
    }
  }
  const naplo = ents.find((e) => e.nev === "trigger_naplo")?.mezok.find((m) => m.nev === "kod");
  const naploKodok = new Set(naplo ? naplo.arg.split("|") : []);
  for (const k of Object.keys(triggerek)) if (!naploKodok.has(k)) gond.push(`trigger ${k} hianyzik a trigger_naplo.kod enumbol`);
  return gond;
}

const [cmd, arg] = process.argv.slice(2);

if (cmd === "export") {
  const forras = arg || process.env.DD_SEMA_FORRAS || "C:/Muhely/domain/double.json";
  if (!existsSync(forras)) { console.log(`Nincs meg a forras: ${forras}`); process.exit(1); }
  const d = JSON.parse(readFileSync(forras, "utf8"));
  const ki = {
    _mi: "A vezerlesi lanc semaja (Double-Double). EXPORT a Muhely deklaraciojabol - ott szerkeszd, itt ne. Utana: node dd_gen.mjs",
    forras: "C:/Muhely/domain/double.json -> vezerlesi_lanc/semak",
    valtozat: d.valtozat,
    semak: d.vezerlesi_lanc.semak,
  };
  mkdirSync(here("dd/"), { recursive: true });
  writeFileSync(SEMA, JSON.stringify(ki, null, 2) + "\n");
  console.log(`dd/sema.json kiirva (valtozat ${d.valtozat}).`);
} else if (cmd === "proba") {
  const s = betolt();
  const gond = ellenoriz(s);
  const g = general(s);
  for (const [k, f] of Object.entries(KIMENETEK)) {
    // a git Windowson CRLF-fel irhatja ki: a sorveg-kulonbseg nem elavulas
    const most = existsSync(f) ? readFileSync(f, "utf8").replace(/\r\n/g, "\n") : null;
    if (most !== g[k]) gond.push(`elavult vagy hianyzik: ${f.replace(here("./"), "")} -> futtasd: node dd_gen.mjs`);
  }
  if (gond.length) { console.log(gond.join("\n")); process.exit(1); }
  console.log(`dd proba: RENDBEN (${g.ents.length} tabla, ${Object.keys(g.triggerek).length} trigger, valtozat ${s.valtozat})`);
} else if (!cmd) {
  const s = betolt();
  const gond = ellenoriz(s);
  if (gond.length) { console.log(gond.join("\n")); process.exit(1); }
  const g = general(s);
  for (const [k, f] of Object.entries(KIMENETEK)) writeFileSync(f, g[k]);
  console.log(`Generalva: functions/_dd_sema.js, functions/_dd_tipusok.ts, dd/schema.sql, dd/minta_lanc.sql (${g.ents.length} tabla).`);
} else {
  console.log("Hasznalat: node dd_gen.mjs [export [forras] | proba]");
  process.exit(1);
}
