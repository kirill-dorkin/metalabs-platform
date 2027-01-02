// Голосование «Куда едем всей группой». Код готов, менять его не нужно.
import express from "express";
import pg from "pg";

const question = process.env.QUESTION ?? "Вопрос не задан";
const places = (process.env.PLACES ?? "Иссык-Куль,Ала-Арча,Сон-Куль").split(",");
const url = process.env.DATABASE_URL;
if (!url) {
  console.log("Нет переменной DATABASE_URL");
  process.exit(1);
}

const db = new pg.Pool({ connectionString: url });
try {
  await db.query("CREATE TABLE IF NOT EXISTS votes (id SERIAL PRIMARY KEY, place TEXT NOT NULL)");
} catch (error) {
  console.log("База не ответила: " + (error as { code?: string }).code);
  process.exit(1);
}

const safe = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const count = async () => {
  const { rows } = await db.query<{ place: string; n: number }>("SELECT place, count(*)::int AS n FROM votes GROUP BY place");
  return places.map((place) => ({ place, votes: rows.find((r) => r.place === place)?.n ?? 0 }));
};

const app = express();
app.use(express.urlencoded({ extended: false }));
app.get("/", async (_req, res) => {
  const buttons = (await count()).map((p) => `<button name="place" value="${safe(p.place)}" style="display:flex;justify-content:space-between;width:100%;margin:10px 0;padding:14px 18px;border:2px solid #17494d;border-radius:12px;background:#fff;font:inherit;cursor:pointer"><span>${safe(p.place)}</span><b>${p.votes}</b></button>`);
  res.send(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Голосование</title>
<body style="max-width:480px;margin:40px auto;padding:0 16px;background:#eef6f5;color:#17494d;font:18px/1.5 system-ui"><h1>${safe(question)}</h1><form method="post" action="/votes">${buttons.join("")}</form>`);
});
app.get("/votes", async (_req, res) => { res.json(await count()); });
app.post("/votes", async (req, res) => {
  const place = String(req.body.place);
  if (places.includes(place)) await db.query("INSERT INTO votes (place) VALUES ($1)", [place]);
  res.redirect("/");
});
app.listen(3000, () => console.log("Голосование: порт 3000"));

// docker stop просит закончить работу: уходим сразу
process.on("SIGTERM", () => process.exit(0));
