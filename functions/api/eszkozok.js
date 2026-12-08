// Az Eszkozok nezet-moduljainak adata: a gepen gyujtott osszefoglalo (data/eszkozok.json, eszkozok_adat.mjs)
// es a webapp sajat D1-adatbazisanak elo tablai (nev, sorok szama).
import { getUser, json } from "../_auth.js";
import adat from "../../data/eszkozok.json";

export async function onRequestGet({ request, env }) {
  if (!(await getUser(request, env))) return json({ error: "Jelentkezz be" }, 401);
  let d1 = [];
  try {
    const { results } = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name").all();
    d1 = await Promise.all(results.map(async ({ name }) => {
      const r = await env.DB.prepare(`SELECT COUNT(*) AS n FROM "${name.replace(/"/g, "")}"`).first();
      return { nev: name, sorok: r ? r.n : null };
    }));
  } catch (e) { d1 = { hiba: String(e.message || e) }; }
  return json({ ...adat, d1 });
}
