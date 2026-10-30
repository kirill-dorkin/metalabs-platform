// Клиент API — ШАГ 2 по ТЗ в TASK.ts (в корне проекта).
// Все запросы приложения — через одну функцию request.
import type { Task } from "./types";

export const api = {
  tasks: async (): Promise<Task[]> => [], // ШАГ 2: GET /tasks
};
