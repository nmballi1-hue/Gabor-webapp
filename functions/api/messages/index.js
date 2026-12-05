import { getUser, json } from "../../_auth.js";
import { ensureSchema } from "../../_db.js";

// GET /api/messages?after=<id> returns messages newer than id (last 200 when omitted)
export async function onRequestGet({ request, env }) {
  if (!(await getUser(request, env))) return json({ error: "Jelentkezz be" }, 401);
  await ensureSchema(env.DB);
  const after = Number(new URL(request.url).searchParams.get("after")) || 0;
  const { results } = after
    ? await env.DB.prepare(
        "SELECT id, author, body, created_at FROM messages WHERE id > ? ORDER BY id LIMIT 500"
      ).bind(after).all()
    : await env.DB.prepare(
        "SELECT * FROM (SELECT id, author, body, created_at FROM messages ORDER BY id DESC LIMIT 200) ORDER BY id"
      ).all();
  return json({ messages: results });
}

export async function onRequestPost({ request, env }) {
  const user = await getUser(request, env);
  if (!user) return json({ error: "Jelentkezz be" }, 401);
  let data;
  try { data = await request.json(); } catch { return json({ error: "Hibás kérés" }, 400); }
  const body = String(data.body || "").trim().slice(0, 2000);
  if (!body) return json({ error: "Üres üzenet" }, 400);
  await ensureSchema(env.DB);
  const message = await env.DB.prepare(
    "INSERT INTO messages (author, body) VALUES (?, ?) RETURNING id, author, body, created_at"
  ).bind(user, body).first();
  return json({ message }, 201);
}
