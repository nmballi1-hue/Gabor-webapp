import { getUser, json } from "../../_auth.js";

// Only the author can delete their own idea
export async function onRequestDelete({ request, env, params }) {
  const user = await getUser(request, env);
  if (!user) return json({ error: "Jelentkezz be" }, 401);
  const res = await env.DB.prepare("DELETE FROM ideas WHERE id = ? AND author = ?")
    .bind(Number(params.id), user).run();
  if (!res.meta.changes) return json({ error: "Nem található, vagy nem a te ötleted" }, 404);
  return json({ ok: true });
}
