// Proba-ertesites (human): POST - a hivo sajat feliratkozasaira most csenget, es visszaadja, mit valaszolt a push-szolgaltato.
import { human, json } from "../../../_dd.js";
import { pushMindenkinek } from "../../../_push.js";

export async function onRequestPost({ request, env }) {
  const g = await human(request, env);
  if (g.hiba) return g.hiba;
  return json(await pushMindenkinek(env, g.r));
}
