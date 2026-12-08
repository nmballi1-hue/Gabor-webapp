// Browser agent: a Web search modul keresesei (dd_kereses). A humán felveszi (var), a gepen futo figyelo
// elviszi (fut), lefuttatja (claude -p, csak WebSearch + WebFetch), es visszairja (kesz | hiba). Kesz utan push.
export const MODELLEK = ["haiku", "sonnet"];

const ki_ = (k) => ({ ...k, linkek: k.linkek ? JSON.parse(k.linkek) : [] });

export async function keresesLista(db, db_ = 30) {
  const { results } = await db.prepare("SELECT * FROM dd_kereses ORDER BY id DESC LIMIT ?").bind(db_).all();
  return results.map(ki_);
}

export async function ujKereses(db, ki, b) {
  const kerdes = String(b?.kerdes || "").trim();
  if (!kerdes) return { status: 400, error: "A kérdés kötelező" };
  if (kerdes.length > 1000) return { status: 400, error: "A kérdés legfeljebb 1000 karakter" };
  const modell = b.modell ? String(b.modell) : "haiku";
  if (!MODELLEK.includes(modell)) return { status: 400, error: "modell: haiku | sonnet" };
  const forrasok = b.forrasok ? String(b.forrasok).trim().slice(0, 500) || null : null;
  const sor = await db.prepare("INSERT INTO dd_kereses (lanc_id, ki, kerdes, forrasok, modell) VALUES (?, ?, ?, ?, ?) RETURNING *")
    .bind(b.lanc_id ? String(b.lanc_id) : null, ki, kerdes, forrasok, modell).first();
  return { status: 201, kereses: ki_(sor) };
}

// Az agent elviszi a legregebbi varakozot (var -> fut); ha nincs, null.
export async function keresesElvisz(db, agentId) {
  const k = await db.prepare(
    `UPDATE dd_kereses SET allapot = 'fut', agent = ? WHERE id = (SELECT id FROM dd_kereses WHERE allapot = 'var' ORDER BY id LIMIT 1)
       AND allapot = 'var' RETURNING *`
  ).bind(agentId).first();
  return k ? ki_(k) : null;
}

export async function keresesEredmeny(db, agentId, b) {
  const id = parseInt(b?.id, 10);
  const k = await db.prepare("SELECT * FROM dd_kereses WHERE id = ?").bind(id || 0).first();
  if (!k) return { status: 404, error: "Nincs ilyen keresés" };
  if (k.allapot !== "fut" || k.agent !== agentId) return { status: 409, error: "A keresés nem nálad fut" };
  const allapot = b.allapot === "kesz" ? "kesz" : b.allapot === "hiba" ? "hiba" : null;
  if (!allapot) return { status: 400, error: "allapot: kesz | hiba" };
  const linkek = Array.isArray(b.linkek) ? b.linkek.slice(0, 20).map((l) => ({ cim: String(l?.cim || l?.url || "").slice(0, 200), url: String(l?.url || "").slice(0, 500) })).filter((l) => /^https?:\/\//.test(l.url)) : [];
  const sor = await db.prepare("UPDATE dd_kereses SET allapot = ?, eredmeny = ?, linkek = ?, kesz_ido = datetime('now') WHERE id = ? RETURNING *")
    .bind(allapot, String(b.eredmeny || "").slice(0, 8000), JSON.stringify(linkek), id).first();
  return { status: 200, kereses: ki_(sor) };
}

// F1: torles (a futo nem torolheto: a figyelo eppen dolgozik rajta)
export async function keresesTorol(db, id) {
  const k = await db.prepare("SELECT allapot FROM dd_kereses WHERE id = ?").bind(parseInt(id, 10) || 0).first();
  if (!k) return { status: 404, error: "Nincs ilyen keresés" };
  if (k.allapot === "fut") return { status: 409, error: "A futó keresés nem törölhető" };
  await db.prepare("DELETE FROM dd_kereses WHERE id = ?").bind(parseInt(id, 10)).run();
  return { status: 200, ok: true };
}

// F2: ujrainditas (kesz vagy hiba -> var; az eredmeny torlodik, a figyelo ujra elviszi)
export async function keresesUjra(db, id) {
  const sor = await db.prepare(
    `UPDATE dd_kereses SET allapot = 'var', eredmeny = NULL, linkek = NULL, agent = NULL, kesz_ido = NULL, ido = datetime('now')
      WHERE id = ? AND allapot IN ('kesz', 'hiba') RETURNING *`
  ).bind(parseInt(id, 10) || 0).first();
  if (!sor) return { status: 409, error: "Csak kész vagy hibás keresés indítható újra" };
  return { status: 200, kereses: ki_(sor) };
}
