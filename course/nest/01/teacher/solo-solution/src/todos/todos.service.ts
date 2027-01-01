// Сервис задач
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";

export type Todo = { id: number; text: string; done: boolean };

@Injectable()
export class TodosService {
  private todos: Todo[] = [
    { id: 1, text: "Купить хлеб", done: false },
    { id: 2, text: "Сделать ДЗ", done: true },
  ];

  findAll(done?: boolean) {
    return done === undefined ? this.todos : this.todos.filter((t) => t.done === done);
  }

  findOne(id: number) {
    const todo = this.todos.find((t) => t.id === id);
    if (!todo) throw new NotFoundException("Нет задачи " + id);
    return todo;
  }

  create(text?: string) {
    if (!text || !text.trim()) throw new BadRequestException("Нужен text");
    const todo = { id: Math.max(0, ...this.todos.map((t) => t.id)) + 1, text: text.trim(), done: false };
    this.todos.push(todo);
    return todo;
  }

  update(id: number, patch: { text?: string; done?: boolean }) {
    const updated = { ...this.findOne(id), ...patch, id };
    this.todos = this.todos.map((t) => (t.id === id ? updated : t));
    return updated;
  }

  remove(id: number) {
    this.findOne(id); // нет задачи: 404
    this.todos = this.todos.filter((t) => t.id !== id);
  }
}
