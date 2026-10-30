// Node.js #3 · Вместе · REST API меню на Express — решение
import express from "express";

type Drink = { id: number; title: string; price: number };

export function createApp() {
  let menu: Drink[] = [
    { id: 1, title: "Латте", price: 250 },
    { id: 2, title: "Раф", price: 280 },
    { id: 3, title: "Капучино", price: 230 },
  ];

  const app = express();
  app.use(express.json());

  app.get("/", (req, res) => {
    res.send("Привет из Express!");
  });

  app.get("/menu", (req, res) => {
    const max = req.query.max;
    res.json(max ? menu.filter((d) => d.price <= Number(max)) : menu);
  });

  app.get("/menu/:id", (req, res) => {
    const id = Number(req.params.id);
    const drink = menu.find((d) => d.id === id);
    if (!drink) return res.status(404).json({ error: "Нет напитка " + id });
    res.json(drink);
  });

  app.post("/menu", (req, res) => {
    const { title, price } = req.body ?? {};
    if (!title || !(price > 0)) return res.status(400).json({ error: "Нужны title и price" });
    const drink = { id: Math.max(0, ...menu.map((d) => d.id)) + 1, title, price };
    menu.push(drink);
    res.status(201).json(drink);
  });

  app.patch("/menu/:id", (req, res) => {
    const id = Number(req.params.id);
    const drink = menu.find((d) => d.id === id);
    if (!drink) return res.status(404).json({ error: "Нет напитка " + id });
    const updated = { ...drink, ...req.body, id };
    menu = menu.map((d) => (d.id === id ? updated : d));
    res.json(updated);
  });

  app.delete("/menu/:id", (req, res) => {
    menu = menu.filter((d) => d.id !== Number(req.params.id));
    res.status(204).end();
  });

  app.use((req, res) => {
    res.status(404).json({ error: "Не найдено" });
  });

  return app;
}
