import { checkPassword, makeSessionCookie, json } from "../_auth.js";

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "Hibás kérés" }, 400); }
  const user = checkPassword(env, body.username, body.password);
  if (!user) return json({ error: "Rossz felhasználónév vagy jelszó" }, 401);
  return json({ user }, 200, { "Set-Cookie": await makeSessionCookie(env, user) });
}
