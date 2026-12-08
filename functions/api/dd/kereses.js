// Browser agent, Web search modul (human): GET - az utolso 30 kereses; POST {kerdes, forrasok?, modell?, lanc_id?} - uj kereses (var);
// POST {ujra: id} - a kesz/hibas kereses ujra var; DELETE {id} - torles (a futo nem).
import { human, body, json } from "../../_dd.js";
import { keresesLista, ujKereses, keresesTorol, keresesUjra } from "../../_dd_kereses.js";

export async function onRequestGet({ request, env }) {
  const g = await human(request, env);
  if (g.hiba) return g.hiba;
  return json({ keresesek: await keresesLista(env.DB) }, 200, { "Cache-Control": "no-store" });
}

export async function onRequestPost({ request, env }) {
  const g = await human(request, env);
  if (g.hiba) return g.hiba;
  const b = await body(request);
  const { status, ...rest } = b && b.ujra !== undefined ? await keresesUjra(env.DB, b.ujra) : await ujKereses(env.DB, g.r, b);
  return json(rest, status);
}

export async function onRequestDelete({ request, env }) {
  const g = await human(request, env);
  if (g.hiba) return g.hiba;
  const b = await body(request);
  const { status, ...rest } = await keresesTorol(env.DB, b?.id);
  return json(rest, status);
}
