// Node.js #3 · Самостоятельно · API задач с Router — решение
import express from "express";
import { createTodosRouter } from "./todos";

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/todos", createTodosRouter());
  app.use((req, res) => {
    res.status(404).json({ error: "Не найдено" });
  });
  return app;
}
