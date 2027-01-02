// API списка покупок. Код готов, менять его не нужно.
import express from "express";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("Нет переменной DATABASE_URL");
  process.exit(1);
}

const db = new pg.Pool({ connectionString: url });
try {
  await db.query("CREATE TABLE IF NOT EXISTS items (id SERIAL PRIMARY KEY, title TEXT NOT NULL)");
} catch (error) {
  // ECONNREFUSED: по этому адресу никто не слушает, ENOTFOUND: такого имени нет, 28P01: неверный пароль
  console.log("База не ответила: " + (error as { code?: string }).code);
  process.exit(1);
}

const app = express();
app.use(express.urlencoded({ extended: false }));

app.get("/", async (_req, res) => {
  const { rows } = await db.query<{ title: string }>("SELECT title FROM items ORDER BY id");
  const list = rows.map((r) => `<li>${r.title.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</li>`).join("");
  res.send(`<!doctype html><html lang="ru"><meta charset="utf-8"><title>Список покупок</title>
<body style="max-width:480px;margin:40px auto;padding:0 16px;font:18px/1.6 system-ui">
<h1>Список покупок</h1><ul>${list || "<p>Пока пусто</p>"}</ul>
<form method="post" action="/items"><input name="title" required maxlength="80" aria-label="Что купить" style="font:inherit;padding:8px"> <button style="font:inherit;padding:8px 16px">Добавить</button></form>`);
});
app.get("/items", async (_req, res) => {
  const { rows } = await db.query("SELECT id, title FROM items ORDER BY id");
  res.json(rows);
});
app.post("/items", async (req, res) => {
  const title = String(req.body.title ?? "").trim().slice(0, 80);
  if (title) await db.query("INSERT INTO items (title) VALUES ($1)", [title]);
  res.redirect("/");
});
app.listen(3000, () => console.log("Список покупок: порт 3000"));

// docker stop просит закончить работу: уходим сразу
process.on("SIGTERM", () => process.exit(0));
