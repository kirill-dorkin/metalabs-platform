// Гостевая книга: GET / показывает записи, POST / добавляет новую
import { createServer } from "node:http";
import pg from "pg";

if (!process.env.DATABASE_URL) {
  console.log("Не знаю, где база: нет DATABASE_URL");
  process.exit(1);
}

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await db.query("CREATE TABLE IF NOT EXISTS notes (id SERIAL PRIMARY KEY, text TEXT NOT NULL)");
} catch {
  console.log("База не отвечает, сервер остановлен");
  process.exit(1);
}

createServer(async (req, res) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  if (req.method === "POST") {
    let text = "";
    for await (const part of req.setEncoding("utf8")) text += part;
    await db.query("INSERT INTO notes (text) VALUES ($1)", [text.slice(0, 200)]);
    res.end("Записано\n");
    return;
  }
  const { rows } = await db.query<{ id: number; text: string }>("SELECT id, text FROM notes ORDER BY id");
  res.end(rows.length ? rows.map((n) => n.id + ". " + n.text + "\n").join("") : "Книга пустая\n");
}).listen(3000, () => console.log("Гостевая книга открыта"));

// docker stop просит закончить работу: уходим сразу
process.on("SIGTERM", () => process.exit(0));
