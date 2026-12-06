// Double-Double: lepes mezoinek modositasa (PATCH) - csak tervezes es beallitas alatt, allapotot nem.
// A lepes-id perjelet tartalmaz (pl. DD-2026-12-06-01/F3), ezert gyujto utvonal: /api/dd/lepes/DD-2026-12-06-01/F3
import { human, json, body, lepesModosit } from "../../../_dd.js";

export async function onRequestPatch({ request, env, params }) {
  const h = await human(request, env);
  if (h.hiba) return h.hiba;
  const id = [].concat(params.id || []).map(decodeURIComponent).join("/");
  const b = await body(request);
  if (!b) return json({ error: "Hibas keres" }, 400);
  const { status, error, ...rest } = await lepesModosit(env.DB, id, b);
  return json(error ? { error } : rest, status);
}
