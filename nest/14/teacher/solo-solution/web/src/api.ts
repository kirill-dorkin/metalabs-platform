// Клиент API книжной полки
import type { Book, NewBook } from "./types";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(API + path, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  // decodeURIComponent — чтобы кириллица в адресе читалась в логе
  console.log("API: " + method + " " + decodeURIComponent(path) + " → " + res.status);
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) throw new Error(Array.isArray(data.message) ? data.message.join("; ") : data.message);
  return data as T;
}

export const api = {
  // поиск — в адресе: ?q=… (encodeURIComponent — пробелы и кириллица)
  books: (q: string) => request<Book[]>("GET", q ? "/books?q=" + encodeURIComponent(q) : "/books"),
  addBook: (book: NewBook) => request<Book>("POST", "/books", book),
  removeBook: (id: number) => request<void>("DELETE", "/books/" + id),
};
