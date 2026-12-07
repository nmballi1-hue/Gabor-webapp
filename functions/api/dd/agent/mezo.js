// Double-Double agent-API: GET /api/dd/agent/mezo[?lanc=<id>] - a csomopont mezo olvasasa (Bearer-token, csak olvas).
// Az agent aktiv lanca (vagy a megadott): stadiumok, lepesek (eredettel), az utolso 500 esemeny, az otlet, a folytatasi pont.
// A gepen futo figyelo (figyelo/claude_figyelo.mjs) ebbol tudja, mi van a mezoben, mielott valaszol a Chat All-ban.
import { agent, json, lancTeljes } from "../../../_dd.js";
import { aktivLanc } from "../../../_dd_agent.js";

export async function onRequestGet({ request, env }) {
  const g = await agent(request, env);
  if (g.hiba) return g.hiba;
  await env.DB.prepare("UPDATE dd_agent SET utolso_jel = datetime('now') WHERE id = ?").bind(g.a.id).run();
  const kert = new URL(request.url).searchParams.get("lanc");
  const id = kert || (await aktivLanc(env.DB, g.a));
  if (!id) return json({ lanc: null }, 200, { "Cache-Control": "no-store" });
  const t = await lancTeljes(env.DB, id);
  if (!t) return json({ error: "Nincs ilyen lanc" }, 404);
  return json(t, 200, { "Cache-Control": "no-store" });
}
