// Double-Double agent-API: POST /api/dd/agent/lepes/<lepes-id> {allapot: fut | kesz | elbukott, kimenet?, megjegyzes?}
// A sajat lepes allapotanak irasa (Bearer-token). A lepes-id perjeles, ezert gyujto utvonal.
import { agent, json, body } from "../../../../_dd.js";
import { agentLepes } from "../../../../_dd_agent.js";

export async function onRequestPost({ request, env, params }) {
  const g = await agent(request, env);
  if (g.hiba) return g.hiba;
  const id = [].concat(params.id || []).map(decodeURIComponent).join("/");
  const b = await body(request);
  if (!b) return json({ error: "Hibas keres" }, 400);
  const { status, error, ...rest } = await agentLepes(env.DB, g.a, id, b);
  return json(error ? { error } : rest, status);
}
