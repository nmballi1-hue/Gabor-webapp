// Double-Double "Chat All" (human): GET ?utan=<id> - az uzenetek; POST {szoveg, lanc_id?} - iras.
import { human, body, json } from "../../_dd.js";
import { chatOlvas, chatIr } from "../../_dd_chat.js";

export async function onRequestGet({ request, env }) {
  const g = await human(request, env);
  if (g.hiba) return g.hiba;
  const utan = Math.max(0, parseInt(new URL(request.url).searchParams.get("utan") || "0", 10) || 0);
  return json({ uzenetek: await chatOlvas(env.DB, utan) }, 200, { "Cache-Control": "no-store" });
}

export async function onRequestPost({ request, env }) {
  const g = await human(request, env);
  if (g.hiba) return g.hiba;
  const { status, ...rest } = await chatIr(env.DB, g.r, await body(request));
  return json(rest, status);
}
