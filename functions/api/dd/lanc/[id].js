// Double-Double: egy lanc teljesen - stadiumok, lepesek, az utolso esemenyek, az agentek.
import { human, json, lancTeljes, agentek } from "../../../_dd.js";

export async function onRequestGet({ request, env, params }) {
  const h = await human(request, env);
  if (h.hiba) return h.hiba;
  const t = await lancTeljes(env.DB, params.id);
  if (!t) return json({ error: "Nincs ilyen lanc" }, 404);
  return json({ en: h.r, ...t, agentek: await agentek(env.DB) });
}
