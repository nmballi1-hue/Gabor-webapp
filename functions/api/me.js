import { getUser, makeSessionCookie, json } from "../_auth.js";

// Called on every page load; renews the session so users stay signed in
export async function onRequestGet({ request, env }) {
  const user = await getUser(request, env);
  if (!user) return json({ user: null });
  return json({ user }, 200, { "Set-Cookie": await makeSessionCookie(env, user) });
}
