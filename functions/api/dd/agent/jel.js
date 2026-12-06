// Double-Double agent-API: POST - szivveres (dd_agent.utolso_jel = most).
import { agent, json } from "../../../_dd.js";
import { agentJel } from "../../../_dd_agent.js";

export async function onRequestPost({ request, env }) {
  const g = await agent(request, env);
  if (g.hiba) return g.hiba;
  const { status, ...rest } = await agentJel(env.DB, g.a);
  return json(rest, status);
}
