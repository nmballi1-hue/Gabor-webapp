import { getUser, parseUsers, json } from "../../_auth.js";
import { ensureSchema } from "../../_db.js";

export async function onRequestGet({ request, env }) {
  if (!(await getUser(request, env))) return json({ error: "Jelentkezz be" }, 401);
  await ensureSchema(env.DB);
  const { results } = await env.DB.prepare(
    `SELECT i.id, i.author, i.title, i.body, i.created_at,
            (SELECT group_concat(a.user) FROM approvals a WHERE a.idea_id = i.id) AS approvals,
            c.sha AS commit_sha, c.path AS commit_path,
            k.lanc_id, l.allapot AS lanc_allapot, l.aktualis_stadium AS lanc_stadium
     FROM ideas i LEFT JOIN idea_commits c ON c.idea_id = i.id
          LEFT JOIN dd_otlet_lanc k ON k.otlet_id = i.id LEFT JOIN dd_lanc l ON l.id = k.lanc_id
     ORDER BY i.created_at DESC, i.id DESC LIMIT 500`
  ).all();
  return json({ ideas: results, approvers: Object.keys(parseUsers(env)), repo: "nmballi1-hue/gabor-webapp" });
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
