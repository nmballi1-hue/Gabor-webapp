// Double-Double agent-API: a gepen futo agent csak KIFELE kapcsolodik (lekerdez, visszair) a sajat Bearer-tokenjevel.
// Az agent csak a sajat lepeseit irhatja: tervezett -> fut (ha minden var_ra kesz vagy jovahagyva), fut -> kesz, fut -> elbukott.
// Jovahagyva-t agent soha nem ir (az a T_OK_COMMIT); vesz vagy stop alatt minden iras elutasitva.
import { AGENT_LEKERDEZES_MP } from "./_dd_sema.js";
import { lancTeljes, naploSor, varRaKesz } from "./_dd.js";

const SZABAD = { tervezett: ["fut"], fut: ["kesz", "elbukott"] };

// Az agent aktiv lanca: ahol resztvevo es fut / veszleallitva; kulonben ahol nyitott lepese van.
export async function aktivLanc(db, a) {
  const r = await db.prepare(
    `SELECT id FROM dd_lanc WHERE (agent_dani = ?1 OR agent_gabor = ?1) AND allapot IN ('fut', 'leallitva_vesz')
     ORDER BY modositva DESC LIMIT 1`
  ).bind(a.id).first();
  if (r) return r.id;
  const l = await db.prepare(
    `SELECT p.lanc_id AS id FROM dd_lepes p JOIN dd_lanc l ON l.id = p.lanc_id
      WHERE p.vegrehajto = ? AND p.allapot <> 'jovahagyva' AND l.allapot NOT IN ('kesz', 'elvetve')
      ORDER BY l.modositva DESC LIMIT 1`
  ).bind(`agent:${a.id}`).first();
  return l?.id || null;
}

export async function agentAllapot(db, a, utan) {
  const agent = { id: a.id, gazda: a.gazda, fo_feladatkor: a.fo_feladatkor, allapot: a.allapot, utolso_jel: a.utolso_jel };
  const stop = a.allapot === "leallitva";
  const lancId = await aktivLanc(db, a);
  const alap = { agent, lekerdezes_mp: AGENT_LEKERDEZES_MP, stop };
  if (!lancId) return { ...alap, lanc: null, sajat_lepesek: [], esemenyek: [], kurzor: utan, vesz: false };
  const t = await lancTeljes(db, lancId, 0);
  const L = t.lanc;
  const st = Object.fromEntries(t.stadiumok.map((s) => [s.kod, s]));
  const sajat = t.lepesek
    .filter((l) => l.vegrehajto === `agent:${a.id}` && ["tervezett", "fut"].includes(l.allapot))
    .map((l) => ({
      ...l,
      indithato: l.allapot === "tervezett" && L.allapot === "fut" && !stop && l.stadium === L.aktualis_stadium
        && st[l.stadium]?.allapot === "fut" && varRaKesz(t.lepesek, l),
    }));
  const { results: esemenyek } = await db.prepare(
    "SELECT * FROM dd_trigger_naplo WHERE lanc_id = ? AND id > ? ORDER BY id LIMIT 200"
  ).bind(lancId, utan).all();
  const kurzor = esemenyek.length ? esemenyek[esemenyek.length - 1].id : utan;
  const { szerep } = szerepe(L, st, a);
  return {
    ...alap,
    lanc: { id: L.id, cim: L.cim, cel: L.cel, allapot: L.allapot, aktualis_stadium: L.aktualis_stadium, szerep },
    sajat_lepesek: sajat, esemenyek, kurzor, vesz: L.allapot === "leallitva_vesz",
  };
}

// Az agent szerepe az aktualis stadiumban: ir | reflektal | null (a feladatkore szerint).
function szerepe(L, st, a) {
  const s = st[L.aktualis_stadium];
  if (!s) return { szerep: null };
  return { szerep: s.ir === a.fo_feladatkor ? "ir" : s.reflektal === a.fo_feladatkor ? "reflektal" : null };
}

export async function agentLepes(db, a, id, b) {
  const l0 = await db.prepare("SELECT * FROM dd_lepes WHERE id = ?").bind(id).first();
  if (!l0) return { status: 404, error: "Nincs ilyen lepes" };
  const t = await lancTeljes(db, l0.lanc_id, 0);
  const L = t.lanc;
  const l = t.lepesek.find((x) => x.id === id);
  const st = Object.fromEntries(t.stadiumok.map((s) => [s.kod, s]));
  const hova = String(b?.allapot || "");
  const megjegyzes = b?.megjegyzes ? String(b.megjegyzes) : null;
  const naplo = (eredmeny, ok = null) => naploSor(db, {
    lanc_id: L.id, kod: "AGENT_ALLAPOT", ki: `agent:${a.id}`, cel_fajta: "lepes", cel_id: id,
    honnan: l.allapot, hova: hova || null, indoklas: megjegyzes, eredmeny, ok,
  });
  const nem = async (status, ok) => { await naplo("elutasitva", ok).run(); return { status, error: ok }; };

  // A gazda orchestratora (a gepen futo figyelo, "@claude fejleszd") a gazda lepeset is viheti: human:<gazda>
  // vagy a lancban a gazda agentje. A parancsot a figyelo csak a gazda chat-uzenetere fogadja el.
  const gazdaje = a.fo_feladatkor === "orchestrator" && ["dani", "gabor"].includes(a.gazda)
    && (l.vegrehajto === `human:${a.gazda}` || (L[`agent_${a.gazda}`] && l.vegrehajto === `agent:${L[`agent_${a.gazda}`]}`));
  if (l.vegrehajto !== `agent:${a.id}` && !gazdaje) return nem(403, "Nem a te lepesed");
  if (L.allapot === "leallitva_vesz") return nem(409, "Veszleallitas: minden iras elutasitva");
  if (a.allapot === "leallitva") return nem(409, "Az agent le van allitva (stop)");
  if (L.allapot !== "fut") return nem(409, `A lanc allapota ${L.allapot}`);
  if (l.stadium !== L.aktualis_stadium || st[l.stadium]?.allapot !== "fut") return nem(409, `A lepes stadiuma (${l.stadium}) most nem fut`);
  if (!(SZABAD[l.allapot] || []).includes(hova)) return nem(409, `Nem engedett atmenet: ${l.allapot} -> ${hova || "?"}`);
  if (hova === "fut" && !varRaKesz(t.lepesek, l)) return nem(409, "Meg nem kesz minden var_ra lepes");

  const stmts = [];
  const kimenet = b.kimenet !== undefined ? (b.kimenet === null ? null : String(b.kimenet)) : undefined;
  stmts.push(db.prepare(
    `UPDATE dd_lepes SET allapot = ?, elozo_allapot = ?, ${kimenet !== undefined ? "kimenet = ?, " : ""}modositva = datetime('now')
      WHERE id = ? AND allapot = ?`
  ).bind(...[hova, l.allapot, ...(kimenet !== undefined ? [kimenet] : []), id, l.allapot]));
  // az agent sajat allapota: fut, amig van futo lepese; kulonben all
  const masFut = t.lepesek.some((x) => x.id !== id && x.vegrehajto === `agent:${a.id}` && x.allapot === "fut");
  stmts.push(db.prepare("UPDATE dd_agent SET allapot = ?, utolso_jel = datetime('now') WHERE id = ? AND allapot <> 'leallitva'")
    .bind(hova === "fut" || masFut ? "fut" : "all", a.id));
  stmts.push(naplo("alkalmazva"));
  await db.batch(stmts);
  const uj = await db.prepare("SELECT * FROM dd_lepes WHERE id = ?").bind(id).first();
  return { status: 200, lepes: { ...uj, var_ra: JSON.parse(uj.var_ra || "[]") } };
}

export async function agentJel(db, a) {
  await db.prepare("UPDATE dd_agent SET utolso_jel = datetime('now') WHERE id = ?").bind(a.id).run();
  return { status: 200, agent: a.id, lekerdezes_mp: AGENT_LEKERDEZES_MP, stop: a.allapot === "leallitva" };
}
