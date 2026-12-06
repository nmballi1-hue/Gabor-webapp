// Double-Double: barmely human trigger {kod, cel_id, indoklas?, ...} -> jogosultsag, feltetel, allapotatmenet, naplo.
// A logika egy helyen: functions/_dd_trigger.js.
import { human, json, body } from "../../_dd.js";
import { trigger } from "../../_dd_trigger.js";

export async function onRequestPost({ request, env }) {
  const h = await human(request, env);
  if (h.hiba) return h.hiba;
  const b = await body(request);
  if (!b) return json({ error: "Hibas keres" }, 400);
  const { status, error, ...rest } = await trigger(env.DB, h.r, b);
  return json(error ? { error, ...rest } : rest, status);
}
