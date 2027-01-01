// Node.js #3 · Домашнее задание · API заметок: решение
import express from "express";
import { getTags, notesRouter } from "./notes";

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/notes", notesRouter);
  app.get("/api/tags", (req, res) => { // бонус
    res.json(getTags());
  });
  app.use((req, res) => {
    res.status(404).json({ error: "Нет адреса " + req.method + " " + req.url });
  });
  return app;
}
