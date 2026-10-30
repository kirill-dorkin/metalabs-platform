// Клиент API (урок 14). ШАГ 1: токен в localStorage и заголовок Authorization — по ТЗ в TASK.ts
import type { Note } from "./types";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  console.log("API: " + method + " " + path + " → " + res.status);
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) throw new Error([data.message].flat().join("; "));
  return data as T;
}

export const api = {
  notes: () => request<Note[]>("GET", "/notes"),
  addNote: (text: string) => request<Note>("POST", "/notes", { text }),
};
