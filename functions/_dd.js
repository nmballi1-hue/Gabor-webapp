// Double-Double motor: kozos segedek a dd API-nak (jogosultsag, beolvasas, allapotgepek, naplo).
// A sema a generalt _dd_sema.js-bol jon (node dd_gen.mjs) - itt csak a viselkedes el.
import { getUser, json } from "./_auth.js";
import { ensureSchema } from "./_db.js";
import {
  FELHASZNALOK, TRIGGEREK, STADIUMOK, STADIUM_BETU, ALAP_SZEREPEK, KIMENET_FAJTA,
  KOTELEZO, SEMA_VERZIO, ENUMOK, AGENT_LEKERDEZES_MP,
} from "./_dd_sema.js";

export { json, STADIUMOK, TRIGGEREK, AGENT_LEKERDEZES_MP };

export const HUMANOK = ["dani", "gabor"];
const KESZ = new Set(["kesz", "jovahagyva"]);

// ---- azonositas

// Human: munkamenet-suti + lekepezes (USERS nev -> resztvevo). Lekepezes nelkul a dd resz nem latszik.
export async function human(request, env) {
  const user = await getUser(request, env);
  if (!user) return { hiba: json({ error: "Jelentkezz be" }, 401) };
  const r = FELHASZNALOK[user];
  if (!r) return { hiba: json({ error: "A Double-Double reszhez nincs jogod" }, 403) };
  await ensureSchema(env.DB);
  return { user, r };
}

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
export async function sha256(s) {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
}

export function ujToken() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return "dd_" + btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Agent: "Authorization: Bearer <token>"; csak a token SHA-256 hash-e van a D1-ben.
export async function agent(request, env) {
  const m = (request.headers.get("Authorization") || "").match(/^Bearer\s+(\S+)$/i);
  if (!m) return { hiba: json({ error: "Hianyzik az agent-token" }, 401) };
  await ensureSchema(env.DB);
  const a = await env.DB.prepare("SELECT * FROM dd_agent WHERE token_hash = ?").bind(await sha256(m[1])).first();
  if (!a) return { hiba: json({ error: "Ismeretlen agent-token" }, 401) };
  return { a };
}

// ---- beolvasas

export async function body(request) {
  try { return await request.json(); } catch { return null; }
}

export function lepesKi(l) {
  if (!l) return l;
  let var_ra = [];
  try { var_ra = JSON.parse(l.var_ra || "[]"); } catch {}
  return { ...l, var_ra };
}

export async function lanc(db, id) {
  return db.prepare("SELECT * FROM dd_lanc WHERE id = ?").bind(id).first();
}

export async function lancTeljes(db, id, esemenyDb = 50) {
  const l = await lanc(db, id);
  if (!l) return null;
  const [st, lp, ev] = await db.batch([
    db.prepare("SELECT * FROM dd_stadium WHERE lanc_id = ?").bind(id),
    db.prepare("SELECT * FROM dd_lepes WHERE lanc_id = ? ORDER BY stadium, sorszam").bind(id),
    db.prepare("SELECT * FROM dd_trigger_naplo WHERE lanc_id = ? ORDER BY id DESC LIMIT ?").bind(id, esemenyDb),
  ]);
  const sorrend = (k) => STADIUMOK.indexOf(k);
  return {
    lanc: l,
    stadiumok: st.results.sort((a, b) => sorrend(a.kod) - sorrend(b.kod)),
    lepesek: lp.results.map(lepesKi).sort((a, b) => sorrend(a.stadium) - sorrend(b.stadium) || a.sorszam - b.sorszam),
    esemenyek: ev.results,
  };
}

export async function agentek(db) {
  const { results } = await db.prepare(
    "SELECT id, gazda, fo_feladatkor, allapot, utolso_jel, letrehozva FROM dd_agent ORDER BY letrehozva"
  ).all();
  return results;
}

// ---- naplo: minden dontes (alkalmazva / elutasitva) ide kerul

export function naploSor(db, n) {
  return db.prepare(
    `INSERT INTO dd_trigger_naplo (lanc_id, kod, ki, cel_fajta, cel_id, honnan, hova, indoklas, eredmeny, ok)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(n.lanc_id, n.kod, n.ki, n.cel_fajta, n.cel_id, n.honnan ?? null, n.hova ?? null,
    n.indoklas ?? null, n.eredmeny, n.ok ?? null);
}

// ---- lepesek

export function lepesId(lancId, stadium, sorszam) {
  return `${lancId}/${STADIUM_BETU[stadium]}${sorszam}`;
}

// A var_ra lista ellenorzese: letezo lepesek ugyanabban a lancban, nem onmaga, nincs kor.
export function varRaHiba(lepesek, id, varRa) {
  if (!Array.isArray(varRa) || varRa.some((x) => typeof x !== "string")) return "a var_ra lepes-id-k listaja legyen";
  const ids = new Set(lepesek.map((l) => l.id));
  for (const v of varRa) {
    if (v === id) return "a lepes nem varhat onmagara";
    if (!ids.has(v)) return `ismeretlen lepes a var_ra-ban: ${v}`;
  }
  const el = new Map(lepesek.map((l) => [l.id, l.id === id ? varRa : l.var_ra]));
  if (!el.has(id)) el.set(id, varRa);
  const lat = new Set(), utban = new Set();
  const kor = (x) => {
    if (utban.has(x)) return true;
    if (lat.has(x)) return false;
    utban.add(x);
    for (const y of el.get(x) || []) if (kor(y)) return true;
    utban.delete(x); lat.add(x);
    return false;
  };
  return kor(id) ? "a var_ra kort okozna" : null;
}

export function varRaKesz(lepesek, l) {
  const m = new Map(lepesek.map((x) => [x.id, x]));
  return l.var_ra.every((v) => KESZ.has(m.get(v)?.allapot));
}

const LEPES_MEZOK = ["cim", "mit", "hol", "osszefugges", "kesz_ha", "proba", "vegrehajto", "var_ra", "bemenet", "kimenet", "worktree", "ag", "reflexio", "sorszam"];

export function vegrehajtoHiba(v) {
  return /^(agent:[\w-]+|human:(dani|gabor)|script:[\w.-]+)$/.test(v || "")
    ? null : "a vegrehajto alakja: agent:<id> | human:dani | human:gabor | script:<nev>";
}

// Uj lepes - csak tervezes es beallitas alatt.
export async function ujLepes(db, b) {
  const t = await lancTeljes(db, b.lanc_id || "", 0);
  if (!t) return { status: 404, error: "Nincs ilyen lanc" };
  if (!["tervezes", "beallitas"].includes(t.lanc.aktualis_stadium) || ["kesz", "elvetve"].includes(t.lanc.allapot))
    return { status: 409, error: "Lepes csak tervezes es beallitas alatt veheto fel" };
  const stadium = b.stadium || "fejlesztes";
  if (!STADIUMOK.includes(stadium)) return { status: 400, error: "Ismeretlen stadium" };
  const sajat = t.lepesek.filter((l) => l.stadium === stadium);
  const sorszam = Number.isInteger(b.sorszam) ? b.sorszam : Math.max(0, ...sajat.map((l) => l.sorszam)) + 1;
  if (sajat.some((l) => l.sorszam === sorszam)) return { status: 409, error: `A ${sorszam}. sorszam foglalt` };
  const id = lepesId(t.lanc.id, stadium, sorszam);
  const l = { id, lanc_id: t.lanc.id, stadium, sorszam, var_ra: b.var_ra || [] };
  for (const k of LEPES_MEZOK) if (k !== "sorszam" && k !== "var_ra" && b[k] !== undefined) l[k] = b[k] === null ? null : String(b[k]);
  const hiany = KOTELEZO.lepes.filter((k) => l[k] === undefined || l[k] === null || l[k] === "");
  if (hiany.length) return { status: 400, error: `Hianyzo mezo: ${hiany.join(", ")}` };
  const vh = vegrehajtoHiba(l.vegrehajto);
  if (vh) return { status: 400, error: vh };
  const vr = varRaHiba(t.lepesek, id, l.var_ra);
  if (vr) return { status: 400, error: vr };
  const kulcsok = Object.keys(l);
  await db.prepare(`INSERT INTO dd_lepes (${kulcsok.join(", ")}) VALUES (${kulcsok.map(() => "?").join(", ")})`)
    .bind(...kulcsok.map((k) => (k === "var_ra" ? JSON.stringify(l.var_ra) : l[k]))).run();
  return { status: 201, lepes: lepesKi(await db.prepare("SELECT * FROM dd_lepes WHERE id = ?").bind(id).first()) };
}

// Lepes mezoinek modositasa - csak tervezes es beallitas alatt, allapotot nem.
export async function lepesModosit(db, id, b) {
  const l0 = await db.prepare("SELECT * FROM dd_lepes WHERE id = ?").bind(id).first();
  if (!l0) return { status: 404, error: "Nincs ilyen lepes" };
  const t = await lancTeljes(db, l0.lanc_id, 0);
  if (!["tervezes", "beallitas"].includes(t.lanc.aktualis_stadium) || ["kesz", "elvetve"].includes(t.lanc.allapot))
    return { status: 409, error: "Lepes csak tervezes es beallitas alatt modosithato" };
  if ("allapot" in b || "elozo_allapot" in b) return { status: 400, error: "Az allapot csak triggerrel valtozik" };
  const set = {};
  for (const k of LEPES_MEZOK) if (b[k] !== undefined && k !== "sorszam") set[k] = b[k];
  if (b.sorszam !== undefined) return { status: 400, error: "A sorszam a T_SORREND triggerrel valtozik" };
  if (!Object.keys(set).length) return { status: 400, error: "Nincs modositando mezo" };
  for (const k of KOTELEZO.lepes) if (k in set && (set[k] === null || set[k] === "")) return { status: 400, error: `${k} nem lehet ures` };
  if ("vegrehajto" in set) { const vh = vegrehajtoHiba(set.vegrehajto); if (vh) return { status: 400, error: vh }; }
  if ("var_ra" in set) { const vr = varRaHiba(t.lepesek, id, set.var_ra); if (vr) return { status: 400, error: vr }; }
  const kulcsok = Object.keys(set);
  await db.prepare(`UPDATE dd_lepes SET ${kulcsok.map((k) => `${k} = ?`).join(", ")}, modositva = datetime('now') WHERE id = ?`)
    .bind(...kulcsok.map((k) => (k === "var_ra" ? JSON.stringify(set[k]) : set[k] === null ? null : String(set[k]))), id).run();
  return { status: 200, lepes: lepesKi(await db.prepare("SELECT * FROM dd_lepes WHERE id = ?").bind(id).first()) };
}

// Uj lanc: allapot tervezett, a harom stadium az alap szereppárral; a T_INDIT inditja.
export async function ujLanc(db, r, b) {
  const cim = String(b?.cim || "").trim(), cel = String(b?.cel || "").trim();
  if (!cim || !cel) return { status: 400, error: "A cim es a cel kotelezo" };
  let id = b.id ? String(b.id).trim() : null;
  if (id && !/^[\w.-]+$/.test(id)) return { status: 400, error: "Az id csak betu, szam, pont, kotojel lehet" };
  if (!id) {
    const nap = new Date().toISOString().slice(0, 10);
    const { results } = await db.prepare("SELECT id FROM dd_lanc WHERE id LIKE ?").bind(`DD-${nap}-%`).all();
    const max = Math.max(0, ...results.map((x) => Number(x.id.split("-").pop()) || 0));
    id = `DD-${nap}-${String(max + 1).padStart(2, "0")}`;
  }
  if (await lanc(db, id)) return { status: 409, error: "Mar van ilyen lanc" };
  await db.batch([
    db.prepare("INSERT INTO dd_lanc (id, cim, cel, letrehozta, sema_verzio) VALUES (?, ?, ?, ?, ?)").bind(id, cim, cel, r, SEMA_VERZIO),
    ...STADIUMOK.map((kod) => db.prepare(
      "INSERT INTO dd_stadium (lanc_id, kod, ir, reflektal, kimenet_fajta) VALUES (?, ?, ?, ?, ?)"
    ).bind(id, kod, ALAP_SZEREPEK[kod].ir, ALAP_SZEREPEK[kod].reflektal, KIMENET_FAJTA[kod])),
  ]);
  return { status: 201, ...(await lancTeljes(db, id)) };
}

// Uj agent: a token csak egyszer latszik, a D1-be a hash-e kerul.
export async function ujAgent(db, r, b) {
  const fk = b?.fo_feladatkor;
  if (!ENUMOK.agent.fo_feladatkor.includes(fk)) return { status: 400, error: "fo_feladatkor: orchestrator | builder" };
  let id = `${r}-${fk}`;
  for (let i = 2; await db.prepare("SELECT 1 FROM dd_agent WHERE id = ?").bind(id).first(); i++) id = `${r}-${fk}-${i}`;
  const token = ujToken();
  await db.prepare("INSERT INTO dd_agent (id, gazda, fo_feladatkor, token_hash) VALUES (?, ?, ?, ?)")
    .bind(id, r, fk, await sha256(token)).run();
  return { status: 201, agent: { id, gazda: r, fo_feladatkor: fk, allapot: "all" }, token,
    figyelem: "A token csak most latszik. A gepen kornyezeti valtozoba tedd (DD_AGENT_TOKEN), soha ne a repoba." };
}
