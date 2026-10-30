// Клиент API — ШАГ 1 по ТЗ в TASK.ts (в корне проекта)
import type { Book } from "./types";

export const api = {
  books: async (_q: string): Promise<Book[]> => [], // ШАГ 1: GET /books, ШАГ 3: ?q=
};
