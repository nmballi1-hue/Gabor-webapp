// Double-Double "Chat All": a kozos beszelgetes - a ket human es az agentek irjak es olvassak.
// ki: "gabor" | "dani" | "agent:<id>". Kurzoros olvasas (utan = az utolso latott id).
export const CHAT_MAX = 2000;

export async function chatOlvas(db, utan = 0, db_ = 100) {
  const { results } = await db.prepare(
    "SELECT id, lanc_id, ki, szoveg, ido FROM dd_chat WHERE id > ? ORDER BY id DESC LIMIT ?"
  ).bind(utan, db_).all();
  return results.reverse();
}

export async function chatIr(db, ki, b) {
  const szoveg = String((b && b.szoveg) || "").trim();
  if (!szoveg) return { status: 400, error: "Üres üzenet" };
  if (szoveg.length > CHAT_MAX) return { status: 400, error: `Legfeljebb ${CHAT_MAX} karakter` };
  const lanc_id = b.lanc_id ? String(b.lanc_id) : null;
  const sor = await db.prepare("INSERT INTO dd_chat (lanc_id, ki, szoveg) VALUES (?, ?, ?) RETURNING id, lanc_id, ki, szoveg, ido")
    .bind(lanc_id, ki, szoveg).first();
  return { status: 201, uzenet: sor };
}
