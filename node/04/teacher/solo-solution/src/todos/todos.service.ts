// Правила задач
import { HttpError } from "../middleware/errors";
import { todosRepository } from "./todos.repository";

export const todosService = {
  list(done?: boolean) {
    const all = todosRepository.findAll();
    return done === undefined ? all : all.filter((t) => t.done === done);
  },
  get(id: number) {
    const todo = todosRepository.findById(id);
    if (!todo) throw new HttpError(404, "Нет задачи " + id);
    return todo;
  },
  create(text: unknown) {
    if (typeof text !== "string" || !text.trim()) throw new HttpError(400, "Нужен text");
    return todosRepository.create(text.trim());
  },
  complete(id: number) {
    this.get(id);
    return todosRepository.update(id, { done: true });
  },
  remove(id: number) {
    todosRepository.remove(id);
  },
  stats() {
    const all = todosRepository.findAll();
    return { total: all.length, done: all.filter((t) => t.done).length };
  },
};
