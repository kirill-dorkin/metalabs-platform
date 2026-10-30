// Клиент API: два токена, автоматическое обновление и один повтор запроса
import type { Note, Pair, User } from "./types";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

export const getAccess = () => localStorage.getItem("access");
const getRefresh = () => localStorage.getItem("refresh");
export function setSession(pair: Pair | null) {
  if (pair) {
    localStorage.setItem("access", pair.accessToken);
    localStorage.setItem("refresh", pair.refreshToken);
  } else {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
  }
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Один refresh на всех: если три запроса получили 401 одновременно — обновляем пару ОДИН раз
// (сервер делает ротацию: второй refresh тем же токеном получил бы 401)
let refreshing: Promise<boolean> | null = null;
function refreshOnce(): Promise<boolean> {
  refreshing ??= (async () => {
    const refreshToken = getRefresh();
    if (!refreshToken) return false;
    const res = await fetch(API + "/auth/refresh", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken }) });
    console.log("API: POST /auth/refresh → " + res.status);
    if (!res.ok) return false;
    setSession(await res.json());
    return true;
  })().finally(() => { refreshing = null; });
  return refreshing;
}

async function request<T>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
  const access = getAccess();
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (access) headers.Authorization = "Bearer " + access;
  const res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  console.log("API: " + method + " " + path + " → " + res.status);
  if (res.status === 401 && access) {
    // access не подошёл — пробуем обновить пару и повторить запрос ОДИН раз
    if (retry && (await refreshOnce())) return request<T>(method, path, body, false);
    setSession(null);
    window.dispatchEvent(new Event("auth:expired"));
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) throw new ApiError(res.status, [data.message].flat().join("; "));
  return data as T;
}

export const api = {
  login: (email: string, password: string) => request<Pair>("POST", "/auth/login", { email, password }),
  // выход на сервере: refresh удаляется из базы — им больше не войти
  logout: () => {
    const refreshToken = getRefresh();
    return refreshToken ? request<void>("POST", "/auth/logout", { refreshToken }) : Promise.resolve();
  },
  me: () => request<User>("GET", "/me"),
  notes: () => request<Note[]>("GET", "/notes"),
  addNote: (text: string) => request<Note>("POST", "/notes", { text }),
  users: () => request<User[]>("GET", "/admin/users"),
};
