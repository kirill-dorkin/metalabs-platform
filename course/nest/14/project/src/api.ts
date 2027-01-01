// Клиент API: все запросы страницы идут через request
import { send } from "./net";

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const init: RequestInit = { method };
  // ▸ 3
  if (body) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  // ◂
  const res = await send(path, init); // это fetch и строка в журнале, см. net.ts
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  // ▸ 5
  if (!res.ok) {
    throw new Error([data.message].flat().join(". "));
  }
  // ◂
  return data;
}
