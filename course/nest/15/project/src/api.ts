// Запросы к отелю. send это fetch: адрес сервера и Content-Type она ставит сама, см. server.ts
import { readPass, savePass, type Pass } from "./pass";
import { send } from "./server";

export async function ask<T>(path: string, retry = true): Promise<T> {
  const headers: Record<string, string> = {};
  // ▸ 3
  const pass = readPass();
  if (pass) headers.Authorization = "Bearer " + pass.key;
  // ◂
  const res = await send(path, { headers });
  // ▸ 6
  if (res.status === 401 && pass && retry) {
    const body = JSON.stringify({ booking: pass.booking });
    const fresh = await send("/renew", { method: "POST", body });
    if (fresh.ok) {
      savePass(await fresh.json());
      return ask(path, false);
    }
  }
  // ◂
  const data = await res.json();
  if (!res.ok) throw new Error(data.message);
  return data;
}

// стойка: имя в обмен на карту
export async function checkIn(name: string): Promise<Pass> {
  const res = await send("/check-in", { method: "POST", body: JSON.stringify({ name }) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message);
  return data;
}
