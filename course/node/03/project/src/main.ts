// Сервер: визитка и адреса. Маршруты фильмов лежат в films.ts
import express from "express";
import { films, filmsRouter } from "./films";

const app = express();
app.use(express.json());

// ▸ 1
app.get("/", (req, res) => {
  res.json({ name: "Айбек", films: films.length });
});
app.use("/api/films", filmsRouter);
// ◂

// всё остальное: стоит последним
app.use((req, res) => {
  res.status(404).json({ error: "Такого адреса нет" });
});

app.listen(3000, () => console.log("Сервер: http://localhost:3000"));
