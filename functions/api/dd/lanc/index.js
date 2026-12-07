// Double-Double: a lancok listaja (GET) es uj lanc (POST). Munkamenet-sutivel, lekepezett humannak.
import { human, json, body, ujLanc, agentek } from "../../../_dd.js";

export async function onRequestGet({ request, env }) {
  const h = await human(request, env);
  if (h.hiba) return h.hiba;
  const { results } = await env.DB.prepare(
    `SELECT l.*, (SELECT otlet_id FROM dd_otlet_lanc k WHERE k.lanc_id = l.id) AS otlet_id, (SELECT count(*) FROM dd_lepes p WHERE p.lanc_id = l.id) AS lepesek,
            (SELECT count(*) FROM dd_lepes p WHERE p.lanc_id = l.id AND p.allapot IN ('kesz','jovahagyva')) AS keszek
       FROM dd_lanc l ORDER BY l.letrehozva DESC`
  ).all();
  return json({ en: h.r, lancok: results, agentek: await agentek(env.DB) });
}

export async function onRequestPost({ request, env }) {
  const h = await human(request, env);
  if (h.hiba) return h.hiba;
  const b = await body(request);
  if (!b) return json({ error: "Hibas keres" }, 400);
  const { status, error, ...rest } = await ujLanc(env.DB, h.r, b);
  return json(error ? { error } : rest, status);
}
