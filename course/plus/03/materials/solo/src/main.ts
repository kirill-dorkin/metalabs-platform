// API банки обещаний. Код готов, менять его не нужно.
import express from "express";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("Нет переменной DATABASE_URL");
  process.exit(1);
}

const db = new pg.Pool({ connectionString: url });
try {
  await db.query("CREATE TABLE IF NOT EXISTS promises (id SERIAL PRIMARY KEY, text TEXT NOT NULL)");
} catch (error) {
  console.log("База не ответила: " + (error as { code?: string }).code);
  process.exit(1);
}

const app = express();
app.use(express.json());
app.get("/promises", async (_req, res) => {
  const { rows } = await db.query("SELECT id, text FROM promises ORDER BY id DESC LIMIT 20");
  res.json(rows);
});
app.post("/promises", async (req, res) => {
  const text = String(req.body?.text ?? "").trim().slice(0, 120);
  if (!text) { res.status(400).json({ error: "Напишите обещание" }); return; }
  const { rows } = await db.query("INSERT INTO promises (text) VALUES ($1) RETURNING id, text", [text]);
  res.status(201).json(rows[0]);
});
app.listen(3000, () => console.log("Банка обещаний: порт 3000"));

// docker stop просит закончить работу: уходим сразу
process.on("SIGTERM", () => process.exit(0));
