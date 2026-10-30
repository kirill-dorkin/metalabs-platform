// Маршруты задач
import express from "express";

type Todo = { id: number; text: string; done: boolean };

export function createTodosRouter() {
  let todos: Todo[] = [
    { id: 1, text: "Купить хлеб", done: false },
    { id: 2, text: "Сделать ДЗ", done: true },
  ];
  const router = express.Router();
  const notFound = (res: express.Response, id: number) => res.status(404).json({ error: "Нет задачи " + id });

  router.get("/", (req, res) => {
    const done = req.query.done;
    res.json(done === undefined ? todos : todos.filter((t) => String(t.done) === done));
  });

  router.get("/:id", (req, res) => {
    const id = Number(req.params.id);
    const todo = todos.find((t) => t.id === id);
    if (!todo) return notFound(res, id);
    res.json(todo);
  });

  router.post("/", (req, res) => {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) return res.status(400).json({ error: "Нужен text" });
    const todo = { id: Math.max(0, ...todos.map((t) => t.id)) + 1, text, done: false };
    todos.push(todo);
    res.status(201).json(todo);
  });

  router.patch("/:id", (req, res) => {
    const id = Number(req.params.id);
    const todo = todos.find((t) => t.id === id);
    if (!todo) return notFound(res, id);
    const updated = { ...todo, ...req.body, id };
    todos = todos.map((t) => (t.id === id ? updated : t));
    res.json(updated);
  });

  router.put("/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!todos.some((t) => t.id === id)) return notFound(res, id);
    const { text, done } = req.body ?? {};
    if (typeof text !== "string" || typeof done !== "boolean") {
      return res.status(400).json({ error: "PUT заменяет целиком: нужны text и done" });
    }
    const replaced = { id, text, done };
    todos = todos.map((t) => (t.id === id ? replaced : t));
    res.json(replaced);
  });

  router.delete("/:id", (req, res) => {
    todos = todos.filter((t) => t.id !== Number(req.params.id));
    res.status(204).end();
  });

  return router;
}
