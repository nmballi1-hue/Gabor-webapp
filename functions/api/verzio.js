// Az app verzioja es a mentesek listaja (data/verzio.json; a mentes.mjs irja, a deployjal frissul).
import { getUser, json } from "../_auth.js";
import verzio from "../../data/verzio.json";

export async function onRequestGet({ request, env }) {
  if (!(await getUser(request, env))) return json({ error: "Jelentkezz be" }, 401);
  return json({ verzio: verzio.verzio, datum: verzio.datum || null, mentesek: (verzio.mentesek || []).slice(-10).reverse() });
}
