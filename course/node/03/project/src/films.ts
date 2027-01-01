// Любимые фильмы: самые любимые стоят первыми
import express from "express";

type Film = { id: number; title: string; minutes: number; likes: number };

export const films: Film[] = [
  { id: 1, title: "🎸 Тайна Коко", minutes: 105, likes: 12 },
  { id: 2, title: "🦁 Король Лев", minutes: 88, likes: 9 },
  { id: 3, title: "🧠 Головоломка", minutes: 95, likes: 8 },
  { id: 4, title: "🧊 Ледниковый период", minutes: 81, likes: 7 },
  { id: 5, title: "🚀 Интерстеллар", minutes: 169, likes: 5 },
];

export const filmsRouter = express.Router();

// ▸ 2
filmsRouter.get("/", (req, res) => {
  res.json(films.map((f) => f.title + ", лайков " + f.likes));
});
// ◂

// ▸ 3
filmsRouter.get("/evening", (req, res) => {
  const time = Number(req.query.time);
  const film = films.find((f) => f.minutes <= time);
  if (!film) return res.status(404).json({ error: "Успеете только чай" });
  res.json(film);
});
// ◂

// ▸ 4
filmsRouter.post("/", (req, res) => {
  const { title, minutes } = req.body;
  if (!title) return res.status(400).json({ error: "Как называется?" });
  films.push({ id: films.length + 1, title, minutes, likes: 0 });
  res.status(201).json({ added: title });
});
// ◂

// ▸ 5
filmsRouter.post("/:id/likes", (req, res) => {
  const film = films.find((f) => f.id === Number(req.params.id));
  if (!film) return res.status(404).json({ error: "Нет такого фильма" });
  film.likes += 1;
  res.status(201).json(film);
});
// ◂
