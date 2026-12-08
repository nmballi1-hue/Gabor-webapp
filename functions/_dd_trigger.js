// Double-Double: a human triggerek EGY kozponti helye (POST /api/dd/trigger).
// Sorrend: cel feloldasa -> indoklas -> lanc-allapot -> stadium -> jogosultsag (ki) -> feltetel -> atmenet + naplo.
// Minden dontes (alkalmazva / elutasitva) a dd_trigger_naplo-ba kerul.
import { TRIGGEREK, STADIUMOK } from "./_dd_sema.js";
import { lanc as lancOlvas, lancTeljes, naploSor, varRaHiba, vegrehajtoHiba } from "./_dd.js";

const MOST = "datetime('now')";
// Egyszeri kivetel a ket humanos jovahagyas alol: lanc -> aki egyedul is atviheti a fejlesztesbe (a naploban latszik).
// Gabor kerese, 2026-12-08: "most az egyszer ne kelljen" (Browser agent, a fejlesztes probaja). Hasznalat utan torolheto.
const EGYSZERI_KIVETEL = { "DD-2026-12-07-02": "gabor" };

class Elutasit {
  constructor(status, ok) { this.status = status; this.ok = ok; }
}
const nem = (status, ok) => { throw new Elutasit(status, ok); };

// A lepes vegrehajto agentje (agent:<id>) vagy null.
const agentIdje = (v) => (/^agent:(.+)$/.exec(v || "") || [])[1] || null;

export async function trigger(db, r, b) {
  const t = TRIGGEREK[b?.kod];
  if (!t) return { status: 400, error: "Ismeretlen trigger" };
  const celId = String(b.cel_id || "");
  if (!celId) return { status: 400, error: "Hianyzik a cel_id" };

  // ---- a cel feloldasa (lanc_id nelkul nem naplozhato, ezert ezek a hibak naplo nelkul mennek vissza)
  let lancId, lepes = null, agent = null, celFajta = t.cel, naploCel = celId;
  if (t.cel === "lanc" || t.cel === "stadium") {
    lancId = celId;
  } else if (t.cel === "lepes") {
    lepes = await db.prepare("SELECT * FROM dd_lepes WHERE id = ?").bind(celId).first();
    if (lepes) lancId = lepes.lanc_id;
    else if (["T_BELESZOL", "T_VALASZ"].includes(b.kod) && (await lancOlvas(db, celId))) { lancId = celId; celFajta = "lanc"; }
    else return { status: 404, error: "Nincs ilyen lepes" };
  } else if (t.cel === "agent") {
    agent = await db.prepare("SELECT * FROM dd_agent WHERE id = ?").bind(celId).first();
    if (!agent) return { status: 404, error: "Nincs ilyen agent" };
    lancId = String(b.lanc_id || "");
  }
  const tl = await lancTeljes(db, lancId, 0);
  if (!tl) return { status: 404, error: "Nincs ilyen lanc" };
  const L = tl.lanc;
  const st = Object.fromEntries(tl.stadiumok.map((s) => [s.kod, s]));
  const akt = L.aktualis_stadium;
  if (t.cel === "stadium") naploCel = `${L.id}/${akt}`;
  if (lepes) lepes = tl.lepesek.find((l) => l.id === lepes.id);
  const indoklas = b.indoklas ? String(b.indoklas).trim() : null;

  const naplo = (eredmeny, x = {}) => naploSor(db, {
    lanc_id: L.id, kod: b.kod, ki: r, cel_fajta: celFajta, cel_id: naploCel, indoklas, eredmeny, ...x,
  });

  try {
    // ---- indoklas
    if (String(t.indoklas || "").startsWith("kotelezo") && !indoklas) nem(400, "Az indoklas kotelezo");
    if (["T_BELESZOL", "T_VALASZ"].includes(b.kod) && !indoklas) nem(400, "Ird be a szoveget (indoklas)");

    // ---- lanc-allapot
    const kellAllapot = { T_INDIT: ["tervezett"], T_VESZ: ["fut"], T_VESZ_VEGE: ["leallitva_vesz"], T_STOP: ["fut", "leallitva_vesz"] }[b.kod] || ["fut"];
    if (!kellAllapot.includes(L.allapot)) nem(409, `A lanc allapota ${L.allapot}; ehhez ${kellAllapot.join(" vagy ")} kell`);

    // ---- stadium
    if (t.stadium !== "mind" && !t.stadium.includes(akt)) nem(409, `Csak ${t.stadium.join(", ")} stadiumban adhato (most: ${akt})`);

    // ---- jogosultsag
    if (t.ki === "dani" || t.ki === "gabor") { if (r !== t.ki) nem(403, `Csak ${t.ki} adhatja`); }
    else if (t.ki === "aki_leallitotta") { if (L.leallitotta !== r) nem(403, `Csak ${L.leallitotta || "aki leallitotta"} indithatja ujra`); }
    else if (t.ki === "sajat_agent_gazdaja") {
      let gazda = null;
      if (agent) gazda = agent.gazda;
      else if (lepes) {
        const h = /^human:(.+)$/.exec(lepes.vegrehajto || "");
        if (h) gazda = h[1];
        else {
          const aid = agentIdje(lepes.vegrehajto);
          const a = aid && (await db.prepare("SELECT gazda FROM dd_agent WHERE id = ?").bind(aid).first());
          if (!a) nem(409, `A lepes vegrehajtoja (${lepes.vegrehajto}) nem letezo agent; elobb a T_ATAD vagy a T_INDIT rendeli hozza`);
          gazda = a.gazda;
        }
      }
      if (gazda !== r) nem(403, "Csak a vegrehajto agent gazdaja adhatja");
    }

    // ---- feltetel + atmenet
    const s = await atmenet(db, b, { L, st, akt, lepes, agent, tl, r });
    await db.batch([...s.stmts, naplo("alkalmazva", { honnan: s.honnan, hova: s.hova })]);
    return { status: 200, eredmeny: "alkalmazva", honnan: s.honnan ?? null, hova: s.hova ?? null, ...(await lancTeljes(db, L.id)) };
  } catch (e) {
    if (!(e instanceof Elutasit)) throw e;
    await naplo("elutasitva", { ok: e.ok }).run();
    return { status: e.status, error: e.ok, eredmeny: "elutasitva" };
  }
}

async function atmenet(db, b, { L, st, akt, lepes, agent, tl, r }) {
  const stmts = [];
  const lancSet = (sql, ...v) => stmts.push(db.prepare(`UPDATE dd_lanc SET ${sql}, modositva = ${MOST} WHERE id = ?`).bind(...v, L.id));
  const stSet = (kod, sql, ...v) => stmts.push(db.prepare(`UPDATE dd_stadium SET ${sql} WHERE lanc_id = ? AND kod = ?`).bind(...v, L.id, kod));
  const lpSet = (id, sql, ...v) => stmts.push(db.prepare(`UPDATE dd_lepes SET ${sql}, modositva = ${MOST} WHERE id = ?`).bind(...v, id));
  const lepesAll = (...a) => { if (!a.includes(lepes.allapot)) nem(409, `A lepes allapota ${lepes.allapot}; ehhez ${a.join(" vagy ")} kell`); };
  const leallitottAgentek = new Set((await db.prepare("SELECT id FROM dd_agent WHERE allapot = 'leallitva'").all()).results.map((a) => a.id));

  switch (b.kod) {
    case "T_INDIT": {
      // a resztvevok a lanc indulasakor rogzulnek: humanonkent az elso agent (vagy a megadott)
      const ag = (await db.prepare("SELECT * FROM dd_agent ORDER BY letrehozva").all()).results;
      const res = {};
      for (const hu of ["dani", "gabor"]) {
        const kert = b[`agent_${hu}`];
        const a = kert ? ag.find((x) => x.id === kert && x.gazda === hu) : ag.find((x) => x.gazda === hu);
        if (kert && !a) nem(400, `agent_${hu}: nincs ilyen agentje (${kert})`);
        res[hu] = a || null;
      }
      lancSet("allapot = 'fut', agent_dani = ?, agent_gabor = ?", res.dani?.id ?? null, res.gabor?.id ?? null);
      stSet("tervezes", "allapot = 'fut'");
      // a szerep-vegrehajto (agent:builder | agent:orchestrator) a resztvevo agentre oldodik fel, ha egyertelmu
      const resztvevok = Object.values(res).filter(Boolean);
      for (const l of tl.lepesek) {
        const szerep = agentIdje(l.vegrehajto);
        if (!["builder", "orchestrator"].includes(szerep)) continue;
        const jelolt = resztvevok.filter((a) => a.fo_feladatkor === szerep);
        if (jelolt.length === 1) lpSet(l.id, "vegrehajto = ?", `agent:${jelolt[0].id}`);
      }
      return { stmts, honnan: "tervezett", hova: "fut" };
    }
    case "T_BELESZOL":
    case "T_VALASZ":
      return { stmts, honnan: null, hova: b.kod === "T_VALASZ" ? "a ⚑ lezarva" : "bejegyzes" };
    case "T_KOV_LEPCSO": {
      if (st.tervezes.allapot !== "fut") nem(409, "A tervezes nem fut");
      const { n } = await db.prepare("SELECT count(*) AS n FROM dd_trigger_naplo WHERE lanc_id = ? AND kod = 'T_KOV_LEPCSO' AND eredmeny = 'alkalmazva'").bind(L.id).first();
      const max = st.tervezes.max_lepcso || 3;
      if (n + 1 >= max) nem(409, `Elerte a lepcsok szamat (${max})`);
      return { stmts, honnan: `${n + 1}. lepcso`, hova: `${n + 2}. lepcso` };
    }
    case "T_ELEG":
      if (st.tervezes.allapot !== "fut") nem(409, "A tervezes nem fut");
      stSet("tervezes", "allapot = 'kesz'");
      stSet("beallitas", "allapot = 'fut', jovahagyta_dani = NULL, jovahagyta_gabor = NULL");
      lancSet("aktualis_stadium = 'beallitas'");
      return { stmts, honnan: "tervezes", hova: "beallitas" };
    case "T_SORREND": {
      lepesAll("tervezett");
      const ki = {}, be = {};
      if (b.var_ra !== undefined) {
        const h = varRaHiba(tl.lepesek, lepes.id, b.var_ra);
        if (h) nem(400, h);
        ki.var_ra = lepes.var_ra; be.var_ra = b.var_ra;
        lpSet(lepes.id, "var_ra = ?", JSON.stringify(b.var_ra));
      }
      if (b.sorszam !== undefined) {
        if (!Number.isInteger(b.sorszam) || b.sorszam < 1) nem(400, "A sorszam pozitiv egesz");
        if (tl.lepesek.some((l) => l.stadium === lepes.stadium && l.sorszam === b.sorszam && l.id !== lepes.id)) nem(409, `A ${b.sorszam}. sorszam foglalt`);
        ki.sorszam = lepes.sorszam; be.sorszam = b.sorszam;
        lpSet(lepes.id, "sorszam = ?", b.sorszam);
      }
      if (!Object.keys(be).length) nem(400, "Adj meg var_ra-t vagy sorszamot");
      return { stmts, honnan: JSON.stringify(ki), hova: JSON.stringify(be) };
    }
    case "T_ATAD": {
      const v = String(b.vegrehajto || "");
      const vh = vegrehajtoHiba(v);
      if (vh) nem(400, vh);
      const aid = agentIdje(v);
      if (!aid || !(await db.prepare("SELECT 1 FROM dd_agent WHERE id = ?").bind(aid).first())) nem(400, "A vegrehajto egy letezo agent legyen (agent:<id>)");
      if (v === lepes.vegrehajto) nem(409, "Mar ez a vegrehajto");
      if (["jovahagyva", "fut"].includes(lepes.allapot)) nem(409, `Futo vagy jovahagyott lepes nem adhato at (${lepes.allapot})`);
      lpSet(lepes.id, "vegrehajto = ?", v);
      return { stmts, honnan: lepes.vegrehajto, hova: v };
    }
    case "T_JOVAHAGY": {
      if (st.beallitas.allapot !== "fut") nem(409, "A beallitas nem fut");
      const sajat = `jovahagyta_${r}`, masik = `jovahagyta_${r === "dani" ? "gabor" : "dani"}`;
      const kivetel = EGYSZERI_KIVETEL[L.id] === r;
      if (st.beallitas[sajat] && !kivetel) nem(409, "Mar jovahagytad; a masik human jovahagyasa kell");
      if (!st.beallitas[sajat]) stSet("beallitas", `${sajat} = ${MOST}`);
      if (!st.beallitas[masik] && !kivetel) return { stmts, honnan: "beallitas fut", hova: "egy jovahagyas" };
      stSet("beallitas", "allapot = 'kesz'");
      stSet("fejlesztes", "allapot = 'fut'");
      lancSet("aktualis_stadium = 'fejlesztes'");
      // a T_VISSZA miatt felfuggesztett fejlesztesi lepesek ujra a sor elejere allnak
      stmts.push(db.prepare(`UPDATE dd_lepes SET allapot = 'tervezett', elozo_allapot = NULL, modositva = ${MOST}
        WHERE lanc_id = ? AND stadium = 'fejlesztes' AND allapot = 'felfuggesztve'`).bind(L.id));
      return { stmts, honnan: "beallitas", hova: kivetel && !st.beallitas[masik] ? "fejlesztes (egyszeri kivetel: a masik human jovahagyasa nelkul)" : "fejlesztes" };
    }
    case "T_OK_COMMIT": {
      if (lepes.stadium !== "fejlesztes") nem(409, "Csak fejlesztesi lepes");
      lepesAll("kesz");
      lpSet(lepes.id, "allapot = 'jovahagyva', elozo_allapot = 'kesz'");
      const maradek = tl.lepesek.filter((l) => l.stadium === "fejlesztes" && l.id !== lepes.id && l.allapot !== "jovahagyva");
      if (!maradek.length) {
        stSet("fejlesztes", "allapot = 'kesz'");
        lancSet("allapot = 'kesz'");
        return { stmts, honnan: "kesz", hova: "jovahagyva; a lanc kesz" };
      }
      return { stmts, honnan: "kesz", hova: "jovahagyva" };
    }
    case "T_UJRA": {
      if (lepes.stadium !== akt) nem(409, "Csak az aktualis stadium lepese");
      lepesAll("elbukott", "kesz", "felfuggesztve");
      const aid = agentIdje(lepes.vegrehajto);
      if (aid && leallitottAgentek.has(aid)) nem(409, "A vegrehajto agent le van allitva (S)");
      lpSet(lepes.id, "allapot = 'fut', elozo_allapot = ?", lepes.allapot);
      return { stmts, honnan: lepes.allapot, hova: "fut" };
    }
    case "T_VISSZA": {
      const i = STADIUMOK.indexOf(akt);
      if (i < 1) nem(409, "Az elso stadiumbol nincs vissza");
      const elozo = STADIUMOK[i - 1];
      stSet(akt, "allapot = 'felfuggesztve'");
      stSet(elozo, elozo === "beallitas" ? "allapot = 'fut', jovahagyta_dani = NULL, jovahagyta_gabor = NULL" : "allapot = 'fut'");
      lancSet("aktualis_stadium = ?", elozo);
      stmts.push(db.prepare(`UPDATE dd_lepes SET allapot = 'felfuggesztve', elozo_allapot = 'fut', modositva = ${MOST}
        WHERE lanc_id = ? AND stadium = ? AND allapot = 'fut'`).bind(L.id, akt));
      return { stmts, honnan: akt, hova: elozo };
    }
    case "T_STOP": {
      // S: a sajat agent leallitasa; ujra megnyomva ujraindul (a felfuggesztett lepesei visszaallnak)
      if (agent.allapot !== "leallitva") {
        stmts.push(db.prepare("UPDATE dd_agent SET allapot = 'leallitva' WHERE id = ?").bind(agent.id));
        stmts.push(db.prepare(`UPDATE dd_lepes SET allapot = 'felfuggesztve', elozo_allapot = 'fut', modositva = ${MOST}
          WHERE vegrehajto = ? AND allapot = 'fut'`).bind(`agent:${agent.id}`));
        return { stmts, honnan: agent.allapot, hova: "leallitva" };
      }
      if (L.allapot !== "fut") nem(409, "Veszleallitas alatt az agent nem indithato ujra");
      stmts.push(db.prepare("UPDATE dd_agent SET allapot = 'all' WHERE id = ?").bind(agent.id));
      stmts.push(db.prepare(`UPDATE dd_lepes SET allapot = 'fut', elozo_allapot = NULL, modositva = ${MOST}
        WHERE vegrehajto = ? AND allapot = 'felfuggesztve' AND elozo_allapot = 'fut'`).bind(`agent:${agent.id}`));
      return { stmts, honnan: "leallitva", hova: "all" };
    }
    case "T_VESZ":
      lancSet("allapot = 'leallitva_vesz', elozo_allapot = ?, leallitotta = ?", L.allapot, r);
      stmts.push(db.prepare(`UPDATE dd_lepes SET allapot = 'felfuggesztve', elozo_allapot = 'fut', modositva = ${MOST}
        WHERE lanc_id = ? AND allapot = 'fut'`).bind(L.id));
      return { stmts, honnan: L.allapot, hova: "leallitva_vesz" };
    case "T_VESZ_VEGE": {
      const vissza = L.elozo_allapot || "fut";
      lancSet("allapot = ?, elozo_allapot = NULL, leallitotta = NULL", vissza);
      // a kulon (S-sel) leallitott agentek lepesei felfuggesztve maradnak
      for (const l of tl.lepesek)
        if (l.allapot === "felfuggesztve" && l.elozo_allapot === "fut" && !leallitottAgentek.has(agentIdje(l.vegrehajto)))
          lpSet(l.id, "allapot = 'fut', elozo_allapot = NULL");
      return { stmts, honnan: "leallitva_vesz", hova: vissza };
    }
  }
  nem(400, "Ennek a triggernek nincs atmenete");
}
