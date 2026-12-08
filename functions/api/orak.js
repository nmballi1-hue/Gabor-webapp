import { getUser, json, parseUsers } from "../_auth.js";
import { ensureSchema } from "../_db.js";
// Claude fejlesztesi oraja: a repoban el (claude_ora.mjs irja), a deployjal frissul
import claudeOrak from "../../data/claude_orak.json";
// Utolag, kezzel rogzitett orak (barki nevere), szinten a repobol
import keziOrak from "../../data/kezi_orak.json";
// Claude tokenjei es lepesei (terv / fejlesztes, az elejetol): a token_elszamolas.mjs generalja
import tokenElsz from "../../data/token_elszamolas.json";

// Heti oravallalas es munkamenet-mero.
// A het hetfotol vasarnapig tart, budapesti ido szerint; kulcsa a hetfo datuma (YYYY-MM-DD).
// Egy munkamenet arra a hetre szamit, amelyiken elinditottak.

const TZ = "Europe/Budapest";

function budapestDate(d = new Date()) {
  // YYYY-MM-DD budapesti ido szerint
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

function mondayOf(ymd) {
  const d = new Date(ymd + "T12:00:00Z");
  const dow = (d.getUTCDay() + 6) % 7; // hetfo = 0
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

function validWeek(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s || "") && mondayOf(s) === s ? s : null;
}

// A Claude-app Usage-szazaleka (Pro: 5 oras es heti limit) a Claude-orabol: a legutobbi meres es a het heti valtozasa
function usageOsszeg(korok) {
  const mert = korok.filter((s) => s.usage_veg || s.usage_kezdet);
  if (!mert.length) return null;
  const u = mert[mert.length - 1], utolso = u.usage_veg || u.usage_kezdet;
  return { ot_ora: utolso.ot_ora, heti: utolso.heti, ido: utolso.ido,
    heti_valtozas: korok.reduce((s, k) => s + (Number(k.usage_heti_valtozas) || 0), 0) };
}

function minutesBetween(a, b) {
  return Math.max(0, (new Date(b) - new Date(a)) / 60000);
}

export async function onRequestGet({ request, env }) {
  const user = await getUser(request, env);
  if (!user) return json({ error: "Jelentkezz be" }, 401);
  await ensureSchema(env.DB);

  const thisWeek = mondayOf(budapestDate());
  const het = validWeek(new URL(request.url).searchParams.get("het")) || thisWeek;
  const now = new Date().toISOString();

  const [{ results: vall }, { results: sess }, { results: open }] = await env.DB.batch([
    env.DB.prepare("SELECT user, orak FROM vallalas WHERE het = ?").bind(het),
    env.DB.prepare(
      "SELECT id, user, kezdet, veg, megjegyzes FROM munkamenet WHERE het = ? ORDER BY kezdet DESC"
    ).bind(het),
    env.DB.prepare("SELECT id, user, kezdet, het FROM munkamenet WHERE veg IS NULL"),
  ]);

  // Kezi bejegyzesek a repobol (data/kezi_orak.json): a nap hetebe szamitanak
  const kWeek = (keziOrak.bejegyzesek || [])
    .filter((b) => /^\d{4}-\d{2}-\d{2}$/.test(b.datum) && mondayOf(b.datum) === het && Number(b.perc) > 0)
    .map((b) => {
      const kezdet = new Date(b.datum + "T12:00:00Z").toISOString();
      const veg = new Date(Date.parse(kezdet) + Number(b.perc) * 60000).toISOString();
      return { id: null, user: String(b.user).toLowerCase(), kezdet, veg, megjegyzes: b.megjegyzes || "", kezi: true };
    });
  const keziPerc = (name) => kWeek.filter((s) => s.user === name).reduce((sum, s) => sum + minutesBetween(s.kezdet, s.veg), 0);

  const names = Object.keys(parseUsers(env)).sort();
  const users = names.map((name) => {
    const perc = keziPerc(name) + sess
      .filter((s) => s.user === name)
      .reduce((sum, s) => sum + minutesBetween(s.kezdet, s.veg || now), 0);
    const fut = open.find((s) => s.user === name) || null;
    const v = vall.find((x) => x.user === name);
    return { user: name, vallalas: v ? v.orak : null, perc: Math.round(perc * 10) / 10, fut };
  });

  // Claude sora: a het munkamenetei a repobol
  const cl = (claudeOrak.munkamenetek || [])
    .map((s, i) => ({ id: null, user: "claude", het: mondayOf(budapestDate(new Date(s.kezdet))), kezdet: s.kezdet, veg: s.veg, megjegyzes: s.megjegyzes || "" }));
  const clWeek = cl.filter((s) => s.het === het);
  const clOpen = cl.find((s) => !s.veg) || null;
  users.push({
    user: "claude", bot: true, vallalas: null,
    perc: Math.round((keziPerc("claude") + clWeek.reduce((sum, s) => sum + minutesBetween(s.kezdet, s.veg || now), 0)) * 10) / 10,
    fut: clOpen ? { id: null, user: "claude", kezdet: clOpen.kezdet, het: clOpen.het } : null,
    tokenek: (tokenElsz.hetek || {})[het] || null,
    usage: usageOsszeg((claudeOrak.munkamenetek || []).filter((s) => mondayOf(budapestDate(new Date(s.kezdet))) === het)),
  });

  const all = [...sess, ...clWeek.map(({ het: _h, ...s }) => s), ...kWeek].sort((a, b) => (a.kezdet < b.kezdet ? 1 : -1));
  const token_elszamolas = { frissitve: tokenElsz.frissitve, osszesen: tokenElsz.osszesen, ma: tokenElsz.ma, penz: tokenElsz.penz,
    fazisok: (tokenElsz.fazisok || []).map(({ kod, cim, tipus, lepesek, tokenek }) => ({ kod, cim, tipus, lepesek, tokenek })) };
  return json({ het, aktualis_het: thisWeek, most: now, users, munkamenetek: all.slice(0, 100), token_elszamolas });
}

export async function onRequestPost({ request, env }) {
  const user = await getUser(request, env);
  if (!user) return json({ error: "Jelentkezz be" }, 401);
  let data;
  try { data = await request.json(); } catch { return json({ error: "Hibás kérés" }, 400); }
  await ensureSchema(env.DB);

  const thisWeek = mondayOf(budapestDate());
  const now = new Date().toISOString();

  if (data.action === "vallalas") {
    const orak = Number(data.orak);
    if (!Number.isFinite(orak) || orak < 0 || orak > 168) return json({ error: "0 és 168 közötti óraszámot adj meg" }, 400);
    const het = validWeek(data.het) || thisWeek;
    if (het < thisWeek) return json({ error: "Lezárt hét vállalása nem módosítható" }, 400);
    await env.DB.prepare(
      "INSERT INTO vallalas (user, het, orak) VALUES (?, ?, ?) ON CONFLICT (user, het) DO UPDATE SET orak = excluded.orak, modositva = datetime('now')"
    ).bind(user, het, Math.round(orak * 4) / 4).run();
    return json({ ok: true });
  }

  if (data.action === "start") {
    const running = await env.DB.prepare("SELECT id FROM munkamenet WHERE user = ? AND veg IS NULL").bind(user).first();
    if (running) return json({ error: "Már fut egy munkameneted" }, 409);
    const s = await env.DB.prepare(
      "INSERT INTO munkamenet (user, het, kezdet) VALUES (?, ?, ?) RETURNING id, user, kezdet, het"
    ).bind(user, thisWeek, now).first();
    return json({ munkamenet: s }, 201);
  }

  if (data.action === "stop") {
    const megjegyzes = String(data.megjegyzes || "").trim().slice(0, 500);
    const s = await env.DB.prepare(
      "UPDATE munkamenet SET veg = ?, megjegyzes = ? WHERE user = ? AND veg IS NULL RETURNING id, user, kezdet, veg, megjegyzes"
    ).bind(now, megjegyzes, user).first();
    if (!s) return json({ error: "Nincs futó munkameneted" }, 409);
    return json({ munkamenet: s });
  }

  if (data.action === "torles") {
    const r = await env.DB.prepare("DELETE FROM munkamenet WHERE id = ? AND user = ?").bind(Number(data.id), user).run();
    if (!r.meta.changes) return json({ error: "Nem található, vagy nem a tiéd" }, 404);
    return json({ ok: true });
  }

  return json({ error: "Ismeretlen művelet" }, 400);
}
