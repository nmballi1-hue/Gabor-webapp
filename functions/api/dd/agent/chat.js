// Double-Double "Chat All" (agent, Bearer-token): GET ?utan=<id> - olvasas; POST {szoveg, lanc_id?} - iras "agent:<id>" neven.
// Leallitott agent nem irhat (olvasni igen).
import { agent, body, json } from "../../../_dd.js";
import { chatOlvas, chatIr } from "../../../_dd_chat.js";

export async function onRequestGet({ request, env }) {
  const g = await agent(request, env);
  if (g.hiba) return g.hiba;
  const utan = Math.max(0, parseInt(new URL(request.url).searchParams.get("utan") || "0", 10) || 0);
  return json({ uzenetek: await chatOlvas(env.DB, utan) }, 200, { "Cache-Control": "no-store" });
}

export async function onRequestPost({ request, env }) {
  const g = await agent(request, env);
  if (g.hiba) return g.hiba;
  if (g.a.allapot === "leallitva") return json({ error: "Leállított agent nem írhat a chatbe" }, 409);
  const { status, ...rest } = await chatIr(env.DB, `agent:${g.a.id}`, await body(request));
  return json(rest, status);
}
