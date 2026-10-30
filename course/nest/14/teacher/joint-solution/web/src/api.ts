// Клиент API: все запросы приложения — через одну функцию request
import type { Task } from "./types";

// адрес API — из web/.env (VITE_API_URL), чтобы на сервере подставить другой
const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(API + path, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  console.log("API: " + method + " " + path + " → " + res.status);
  if (res.status === 204) return undefined as T; // 204 — тела нет
  const data = await res.json();
  // ошибки Nest: { statusCode, message: строка или массив, error }
  if (!res.ok) throw new Error(Array.isArray(data.message) ? data.message.join("; ") : data.message);
  return data as T;
}

export const api = {
  tasks: () => request<Task[]>("GET", "/tasks"),
  addTask: (title: string) => request<Task>("POST", "/tasks", { title }),
  updateTask: (id: number, patch: Partial<Pick<Task, "title" | "done">>) => request<Task>("PATCH", "/tasks/" + id, patch),
  removeTask: (id: number) => request<void>("DELETE", "/tasks/" + id),
};
