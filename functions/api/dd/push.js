// Web Push feliratkozas (human): GET - {kulcs} (a VAPID nyilvanos kulcs; ha nincs, a szerver most general);
// POST {endpoint, keys: {p256dh, auth}} - feliratkozas; DELETE {endpoint} - leiratkozas.
import { human, body, json } from "../../_dd.js";
import { vapidKulcs } from "../../_push.js";

export async function onRequestGet({ request, env }) {
  const g = await human(request, env);
  if (g.hiba) return g.hiba;
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM dd_push WHERE ki = ?").bind(g.r).first();
  return json({ kulcs: (await vapidKulcs(env))?.pub || null, feliratkozasaid: n?.n || 0 });
}

export async function onRequestPost({ request, env }) {
  const g = await human(request, env);
  if (g.hiba) return g.hiba;
  const b = await body(request);
  if (!b || !/^https:\/\//.test(String(b.endpoint || ""))) return json({ error: "Hibas feliratkozas" }, 400);
  await env.DB.prepare("INSERT OR REPLACE INTO dd_push (endpoint, ki, p256dh, auth) VALUES (?, ?, ?, ?)")
    .bind(String(b.endpoint), g.r, String(b.keys?.p256dh || ""), String(b.keys?.auth || "")).run();
  return json({ ok: true }, 201);
}

export async function onRequestDelete({ request, env }) {
  const g = await human(request, env);
  if (g.hiba) return g.hiba;
  const b = await body(request);
  await env.DB.prepare("DELETE FROM dd_push WHERE endpoint = ?").bind(String(b?.endpoint || "")).run();
  return json({ ok: true });
}
