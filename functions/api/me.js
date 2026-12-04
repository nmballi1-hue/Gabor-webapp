import { getUser, json } from "../_auth.js";

export async function onRequestGet({ request, env }) {
  return json({ user: await getUser(request, env) });
}
