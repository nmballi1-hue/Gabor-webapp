// Browser agent, Web search modul (human): GET - az utolso 30 kereses; POST {kerdes, forrasok?, modell?, lanc_id?} - uj kereses (var).
import { human, body, json } from "../../_dd.js";
import { keresesLista, ujKereses } from "../../_dd_kereses.js";

export async function onRequestGet({ request, env }) {
  const g = await human(request, env);
  if (g.hiba) return g.hiba;
  return json({ keresesek: await keresesLista(env.DB) }, 200, { "Cache-Control": "no-store" });
}

export async function onRequestPost({ request, env }) {
  const g = await human(request, env);
  if (g.hiba) return g.hiba;
  const { status, ...rest } = await ujKereses(env.DB, g.r, await body(request));
  return json(rest, status);
}
