// Маршруты заметок
import express from "express";

type Note = { id: number; text: string; tag: string };
let notes: Note[] = [
  { id: 1, text: "Купить подарок", tag: "дом" },
  { id: 2, text: "Прочитать главу", tag: "учёба" },
  { id: 3, text: "Позвонить в банк", tag: "дела" },
  { id: 4, text: "Повторить Express", tag: "учёба" },
  { id: 5, text: "Полить цветы", tag: "дом" },
];

const isText = (v: unknown) => typeof v === "string" && v.trim() !== "";

export const notesRouter = express.Router();

notesRouter.get("/", (req, res) => {
  const { tag, q, sort } = req.query;
  let list = notes;
  if (tag) list = list.filter((n) => n.tag === tag);
  if (q) list = list.filter((n) => n.text.toLowerCase().includes(String(q).toLowerCase()));
  if (sort === "text") list = sortByText(list); // бонус
  const limit = Number(req.query.limit ?? 10);
  const page = Number(req.query.page ?? 1);
  res.set("X-Total-Count", String(list.length));
  res.json(list.slice((page - 1) * limit, page * limit));
});

notesRouter.get("/:id", (req, res) => {
  const id = Number(req.params.id);
  const note = notes.find((n) => n.id === id);
  if (!note) return res.status(404).json({ error: "Нет заметки " + id });
  res.json(note);
});

notesRouter.post("/", (req, res) => {
  const { text, tag } = req.body;
  if (!isText(text) || !isText(tag)) return res.status(400).json({ error: "Нужны text и tag" });
  const note = { id: Math.max(0, ...notes.map((n) => n.id)) + 1, text, tag };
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
  const id = Number(req.params.id);
  if (!notes.some((n) => n.id === id)) return res.status(404).json({ error: "Нет заметки " + id });
  notes = notes.filter((n) => n.id !== id);
  res.status(204).end();
});

// ── БОНУС ──
export const getTags = () => [...new Set(notes.map((n) => n.tag))].sort();

function sortByText(list: Note[]) {
  return [...list].sort((a, b) => a.text.localeCompare(b.text));
}
