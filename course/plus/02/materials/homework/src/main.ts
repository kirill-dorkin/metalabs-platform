// Имена для котов из приюта. Код готов, менять его не нужно.
import express from "express";

const shelter = process.env.SHELTER ?? "Приют без названия";
const port = Number(process.env.PORT ?? 3000);

const names: Record<string, string[]> = {
  "рыжий": ["Абрикос", "Фокс", "Курага"],
  "чёрный": ["Уголёк", "Кодекс", "Полночь"],
  "белый": ["Каймак", "Зефир", "Айран"],
};
let n = 0;

const app = express();
app.get("/", (_req, res) => { res.json({ shelter, colors: Object.keys(names) }); });
app.get("/name", (req, res) => {
  const list = names[String(req.query.color)];
  if (!list) { res.status(404).json({ error: "Такого окраса в списке нет" }); return; }
  res.json({ shelter, name: list[n++ % list.length] });
});
app.listen(port, () => console.log(shelter + ": порт " + port));

// docker stop просит закончить работу: уходим сразу
process.on("SIGTERM", () => process.exit(0));
