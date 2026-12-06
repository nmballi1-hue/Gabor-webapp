// Double-Double: uj lepes (POST) - csak tervezes es beallitas alatt.
import { human, json, body, ujLepes } from "../../../_dd.js";

export async function onRequestPost({ request, env }) {
  const h = await human(request, env);
  if (h.hiba) return h.hiba;
  const b = await body(request);
  if (!b) return json({ error: "Hibas keres" }, 400);
  const { status, error, ...rest } = await ujLepes(env.DB, b);
  return json(error ? { error } : rest, status);
}
