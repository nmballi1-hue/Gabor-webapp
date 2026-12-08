// Browser agent (agent, Bearer): GET - elviszi a legregebbi varakozo keresest (var -> fut), {kereses: null}, ha nincs;
// POST {id, allapot: kesz | hiba, eredmeny, linkek: [{cim, url}]} - visszairja, utana push mindenkinek, aki feliratkozott.
import { agent, body, json } from "../../../_dd.js";
import { keresesElvisz, keresesEredmeny } from "../../../_dd_kereses.js";
import { pushMindenkinek } from "../../../_push.js";

export async function onRequestGet({ request, env }) {
  const g = await agent(request, env);
  if (g.hiba) return g.hiba;
  if (g.a.allapot === "leallitva") return json({ kereses: null, stop: true });
  return json({ kereses: await keresesElvisz(env.DB, g.a.id) }, 200, { "Cache-Control": "no-store" });
}

export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  const g = await agent(request, env);
  if (g.hiba) return g.hiba;
  const { status, error, ...rest } = await keresesEredmeny(env.DB, g.a.id, await body(request));
  if (error) return json({ error }, status);
  ctx.waitUntil(pushMindenkinek(env).catch(() => {}));
  return json(rest, status);
}
