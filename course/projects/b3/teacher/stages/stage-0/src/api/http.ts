// ═══ Готовый файл, НЕ трогаем ═══
// Настоящий клиент API — для блока 4, когда появится свой сервер на NestJS.
// Включается, если в .env задан VITE_API_URL. Контракт (что должен уметь сервер):
//
//   POST  /auth/login            { email, password }  → { token, user }        401 — неверные данные
//   GET   /auth/me                                    → user                   401 — нет токена
//   GET   /orders                                     → Order[] (сегодня + все незакрытые)
//   GET   /orders/:id                                 → Order                  404
//   PATCH /orders/:id/status     { status }           → Order                  409 — недопустимый переход
//   GET   /products                                   → Product[]
//   PATCH /products/:id          { available }        → Product                404
//   GET   /stats/today                                → Stats                  403 — не admin
//
// Все адреса, кроме /auth/login, — с заголовком Authorization: Bearer <token>.

import { ApiError, type Order, type OrderStatus, type Product, type Session, type Stats, type User } from "./types";

const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

let token: string | null = null;
export function setToken(t: string | null) {
  token = t;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Сервер недоступен — проверьте, что API запущен");
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    throw new ApiError(res.status, msg || `Ошибка ${res.status}`);
  }
  return data as T;
}

export const httpApi = {
  login: (email: string, password: string) => request<Session>("POST", "/auth/login", { email, password }),
  me: () => request<User>("GET", "/auth/me"),
  getOrders: () => request<Order[]>("GET", "/orders"),
  getOrder: (id: number) => request<Order>("GET", `/orders/${id}`),
  setOrderStatus: (id: number, status: OrderStatus) => request<Order>("PATCH", `/orders/${id}/status`, { status }),
  getProducts: () => request<Product[]>("GET", "/products"),
  setProductAvailable: (id: number, available: boolean) => request<Product>("PATCH", `/products/${id}`, { available }),
  getStats: () => request<Stats>("GET", "/stats/today"),
};
