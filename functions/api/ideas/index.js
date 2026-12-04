import { getUser, json } from "../../_auth.js";

// Creates the table on first use, so no separate DB setup step is needed
let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS ideas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')))`),
    db.prepare("CREATE INDEX IF NOT EXISTS ideas_created ON ideas (created_at DESC)"),
  ]);
  schemaReady = true;
}

export async function onRequestGet({ request, env }) {
  if (!(await getUser(request, env))) return json({ error: "Jelentkezz be" }, 401);
  await ensureSchema(env.DB);
  const { results } = await env.DB.prepare(
    "SELECT id, author, title, body, created_at FROM ideas ORDER BY created_at DESC, id DESC LIMIT 500"
  ).all();
  return json({ ideas: results });
}

export async function onRequestPost({ request, env }) {
  const user = await getUser(request, env);
  if (!user) return json({ error: "Jelentkezz be" }, 401);
  let data;
  try { data = await request.json(); } catch { return json({ error: "Hibás kérés" }, 400); }
  const title = String(data.title || "").trim().slice(0, 200);
  const body = String(data.body || "").trim().slice(0, 5000);
  if (!title) return json({ error: "Adj meg egy címet" }, 400);
  await ensureSchema(env.DB);
  const idea = await env.DB.prepare(
    "INSERT INTO ideas (author, title, body) VALUES (?, ?, ?) RETURNING id, author, title, body, created_at"
  ).bind(user, title, body).first();
  return json({ idea }, 201);
}
