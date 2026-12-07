import { getUser, json } from "../../../_auth.js";
import { ensureSchema } from "../../../_db.js";

// POST approves an idea for committing to GitHub, DELETE withdraws the approval.
// Once any one user has approved, the commit-ideas workflow commits it.
async function committed(env, id) {
  return !!(await env.DB.prepare("SELECT 1 FROM idea_commits WHERE idea_id = ?").bind(id).first());
}

export async function onRequestPost({ request, env, params }) {
  const user = await getUser(request, env);
  if (!user) return json({ error: "Jelentkezz be" }, 401);
  await ensureSchema(env.DB);
  const id = Number(params.id);
  if (!(await env.DB.prepare("SELECT 1 FROM ideas WHERE id = ?").bind(id).first()))
    return json({ error: "Nincs ilyen ötlet" }, 404);
  await env.DB.prepare("INSERT OR IGNORE INTO approvals (idea_id, user) VALUES (?, ?)").bind(id, user).run();
  return json({ ok: true });
}

export async function onRequestDelete({ request, env, params }) {
  const user = await getUser(request, env);
  if (!user) return json({ error: "Jelentkezz be" }, 401);
  await ensureSchema(env.DB);
  const id = Number(params.id);
  if (await committed(env, id)) return json({ error: "Már fent van a GitHubon" }, 409);
  await env.DB.prepare("DELETE FROM approvals WHERE idea_id = ? AND user = ?").bind(id, user).run();
  return json({ ok: true });
}
