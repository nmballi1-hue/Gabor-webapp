// Az Architektura ful adata: a node architektura.mjs altal generalt osszefoglalo
import { getUser, json } from "../_auth.js";
import architektura from "../../data/architektura.json";

export async function onRequestGet({ request, env }) {
  if (!(await getUser(request, env))) return json({ error: "Jelentkezz be" }, 401);
  return json(architektura);
}
