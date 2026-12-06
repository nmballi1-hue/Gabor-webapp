// Double-Double: agentek (human oldal). GET: lista token nelkul; POST {fo_feladatkor}: uj agent, a token EGYSZER latszik.
import { human, json, body, ujAgent, agentek } from "../../../_dd.js";

export async function onRequestGet({ request, env }) {
  const h = await human(request, env);
  if (h.hiba) return h.hiba;
  return json({ en: h.r, agentek: await agentek(env.DB) });
}

export async function onRequestPost({ request, env }) {
  const h = await human(request, env);
  if (h.hiba) return h.hiba;
  const { status, error, ...rest } = await ujAgent(env.DB, h.r, await body(request));
  return json(error ? { error } : rest, status, { "Cache-Control": "no-store" });
}
