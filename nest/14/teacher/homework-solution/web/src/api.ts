// Клиент API каталога: ошибки — свой класс ApiError со статусом и списком сообщений
import type { NewProduct, Page, Product } from "./types";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

export class ApiError extends Error {
  constructor(public status: number, public messages: string[]) {
    super(messages.join("; "));
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(API + path, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  console.log("API: " + method + " " + decodeURIComponent(path) + " → " + res.status);
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) throw new ApiError(res.status, Array.isArray(data.message) ? data.message : [data.message]);
  return data as T;
}

export const api = {
  // URLSearchParams собирает ?page=1&q=… и сам кодирует
  products: (page: number, q: string) => {
    const params = new URLSearchParams({ page: String(page) });
    if (q) params.set("q", q);
    return request<Page<Product>>("GET", "/products?" + params);
  },
  addProduct: (p: NewProduct) => request<Product>("POST", "/products", p),
  removeProduct: (id: number) => request<void>("DELETE", "/products/" + id),
};
