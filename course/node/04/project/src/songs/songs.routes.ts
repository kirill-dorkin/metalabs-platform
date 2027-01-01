// Маршруты и контроллеры: взять данные из req, позвать сервис, ответить через res
import express from "express";
import type { Song } from "./songs.repository";
import { songsService } from "./songs.service";

// что видят гости: вместо списка имён число голосов
const show = ({ id, song, guest, fans }: Song) => ({ id, song, guest, votes: fans.length });

export const songsRouter = express.Router();

songsRouter.get("/", (req, res) => {
  res.json(songsService.list().map(show));
});

songsRouter.post("/:id/votes", (req, res) => {
  res.json(show(songsService.vote(Number(req.params.id), req.body.guest ?? "Гость")));
});

// ▸ 4
songsRouter.post("/", (req, res) => {
  const { song, guest } = req.body;
  const added = songsService.add(song, guest);
  res.status(201).json(show(added));
});
// ◂
