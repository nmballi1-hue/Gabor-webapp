// Double-Double: uj lepes (POST) - csak tervezes es beallitas alatt.
// Humannak munkamenet-sutivel (eredet alapja: prompt ✎), agentnek Bearer-tokennel (eredet alapja: auto ⚙;
// az agent csak a sajat lancaba irhat). A kero az eredetet megadhatja: auto | prompt | info | vegyes.
import { human, agent, json, body, ujLepes } from "../../../_dd.js";

export async function onRequestPost({ request, env }) {
  let ki;
  if (/^Bearer\s/i.test(request.headers.get("Authorization") || "")) {
    const g = await agent(request, env);
    if (g.hiba) return g.hiba;
    if (g.a.allapot === "leallitva") return json({ error: "Az agent le van allitva (stop)" }, 409);
    ki = { fajta: "agent", a: g.a };
  } else {
    const h = await human(request, env);
    if (h.hiba) return h.hiba;
    ki = { fajta: "human", r: h.r };
  }
  const b = await body(request);
  if (!b) return json({ error: "Hibas keres" }, 400);
  const { status, error, ...rest } = await ujLepes(env.DB, b, ki);
  return json(error ? { error } : rest, status);
}
