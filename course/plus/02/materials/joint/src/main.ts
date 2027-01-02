// API столовой. Код готов, менять его не нужно.
import express from "express";

const name = process.env.CANTEEN ?? "Столовая без имени";
const port = Number(process.env.PORT ?? 3000);

const menu = [
  { id: 1, title: "Лагман", price: 180 },
  { id: 2, title: "Плов", price: 170 },
  { id: 3, title: "Компот", price: 30 },
];

const app = express();
app.get("/", (_req, res) => { res.json({ canteen: name, dishes: menu.length }); });
app.get("/menu", (_req, res) => { res.json(menu); });
app.listen(port, () => console.log(name + ": порт " + port));

// docker stop просит закончить работу: уходим сразу
process.on("SIGTERM", () => process.exit(0));
