// Клиент API: токен хранится в localStorage и уходит в каждом запросе
import type { Entry, User } from "./types";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";
const TOKEN = "token";

export const getToken = () => localStorage.getItem(TOKEN);
export const setToken = (token: string | null) => (token ? localStorage.setItem(TOKEN, token) : localStorage.removeItem(TOKEN));

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token; // как в Thunder Client на уроке 12
  const res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  console.log("API: " + method + " " + path + " → " + res.status);
  // токен был, но сервер его не принял (истёк, подделан) — сессии больше нет
  if (res.status === 401 && token) {
    setToken(null);
    window.dispatchEvent(new Event("auth:expired"));
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) throw new ApiError(res.status, [data.message].flat().join("; "));
  return data as T;
}

export const api = {
  login: (email: string, password: string) => request<{ accessToken: string }>("POST", "/auth/login", { email, password }),
  register: (name: string, email: string, password: string) => request<User>("POST", "/auth/register", { name, email, password }),
  me: () => request<User>("GET", "/auth/me"),
  entries: () => request<Entry[]>("GET", "/entries"),
  addEntry: (text: string, mood: number) => request<Entry>("POST", "/entries", { text, mood }),
};
