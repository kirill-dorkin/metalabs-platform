// Маршруты заметок
import express from "express";

type Note = { id: number; text: string; tag: string };

let notes: Note[] = [];

export function resetNotes() {
  notes = [
    { id: 1, text: "Купить подарок", tag: "дом" },
    { id: 2, text: "Прочитать главу", tag: "учёба" },
    { id: 3, text: "Позвонить в банк", tag: "дела" },
    { id: 4, text: "Повторить Express", tag: "учёба" },
    { id: 5, text: "Полить цветы", tag: "дом" },
  ];
}
resetNotes();

export const getTags = () => [...new Set(notes.map((n) => n.tag))].sort();

const isText = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

export const notesRouter = express.Router();

notesRouter.get("/", (req, res) => {
  const { tag, q, sort } = req.query;
  let list = notes;
  if (typeof tag === "string") list = list.filter((n) => n.tag === tag);
  if (typeof q === "string") list = list.filter((n) => n.text.toLowerCase().includes(q.toLowerCase()));
  if (sort === "text") list = [...list].sort((a, b) => a.text.localeCompare(b.text));
  const limit = Number(req.query.limit) || 10;
  const page = Number(req.query.page) || 1;
  res.set("X-Total-Count", String(list.length));
  res.json(list.slice((page - 1) * limit, page * limit));
});

notesRouter.get("/:id", (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ error: "Нет заметки " + req.params.id });
  res.json(note);
});

notesRouter.post("/", (req, res) => {
  const { text, tag } = req.body ?? {};
  if (!isText(text) || !isText(tag)) return res.status(400).json({ error: "Нужны text и tag" });
  const note = { id: Math.max(0, ...notes.map((n) => n.id)) + 1, text: text.trim(), tag: tag.trim() };
  notes.push(note);
  res.status(201).json(note);
});

notesRouter.patch("/:id", (req, res) => {
  const id = Number(req.params.id);
  const note = notes.find((n) => n.id === id);
  if (!note) return res.status(404).json({ error: "Нет заметки " + id });
  const updated = { ...note, ...req.body, id };
  notes = notes.map((n) => (n.id === id ? updated : n));
  res.json(updated);
});

notesRouter.delete("/:id", (req, res) => {
  notes = notes.filter((n) => n.id !== Number(req.params.id));
  res.status(204).end();
});
