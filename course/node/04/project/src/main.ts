// Сборка: запрос идёт по этим строкам сверху вниз
import express from "express";
import type { RequestHandler } from "express";
import { errorHandler, HttpError, notFound } from "./middleware/errors";
import { page } from "./page";
import { songsRouter } from "./songs/songs.routes";

const app = express();
app.use(express.json());

// ▸ 1
const journal: RequestHandler = (req, res, next) => {
  const guest = req.body.guest ?? "Гость";
  if (req.method === "POST") console.log(guest + ": " + req.originalUrl);
  next();
};
app.use(journal);
// ◂

// ▸ 5
const noShark: RequestHandler = (req, res, next) => {
  const song = String(req.body.song).toLowerCase();
  if (song.includes("baby shark"))
    return next(new HttpError(400, "Только не это!"));
  next();
};
app.use(noShark);
// ◂

app.get("/", (req, res) => {
  res.send(page);
});
app.use("/songs", songsRouter);
app.use(notFound);
app.use(errorHandler);

app.listen(3000, () => console.log("Хит-парад: http://localhost:3000"));
