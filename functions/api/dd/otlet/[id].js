// Double-Double: egy otlet megnyitasa a Muhelyben (POST /api/dd/otlet/<otlet-id>).
// Ha az otletnek mar van lanca, azt adja vissza; ha nincs, letrehozza (cim es cel az otletbol) es osszekoti.
// Valasz: {lanc_id, uj} - a felulet erre valt a Muhely fulre es a folytatasi ponthoz gorget.
import { human, json, otletLanc } from "../../../_dd.js";

export async function onRequestPost({ request, env, params }) {
  const h = await human(request, env);
  if (h.hiba) return h.hiba;
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) return json({ error: "Hibas otlet-id" }, 400);
  const { status, error, ...rest } = await otletLanc(env.DB, h.r, id);
  return json(error ? { error } : rest, status);
}
