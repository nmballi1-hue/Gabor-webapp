// Double-Double agent-API: GET ?utan=<naplo_id> - a gep lekerdezese (Bearer-token). Kurzoros: az agent
// megjegyzi a valaszban kapott kurzort (az utolso latott naplo-id), nincs kulon nyugtazas. 10 mp-enkent.
import { agent, json } from "../../../_dd.js";
import { agentAllapot } from "../../../_dd_agent.js";

export async function onRequestGet({ request, env }) {
  const g = await agent(request, env);
  if (g.hiba) return g.hiba;
  // a lekerdezes maga is eletjel: ebbol latja a felulet, hogy az agent online-e
  await env.DB.prepare("UPDATE dd_agent SET utolso_jel = datetime('now') WHERE id = ?").bind(g.a.id).run();
  const utan = Math.max(0, parseInt(new URL(request.url).searchParams.get("utan") || "0", 10) || 0);
  return json(await agentAllapot(env.DB, g.a, utan), 200, { "Cache-Control": "no-store" });
}
