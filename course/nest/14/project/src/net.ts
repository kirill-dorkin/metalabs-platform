// Отправка запроса готова. Есть адрес API (его задаёт vite.config.mjs): отвечает сервер на NestJS из папки api.
// Адреса нет (так на странице курса): отвечает учебный сервер demo.ts, правила у него те же
import { demo } from "./demo";

const API = import.meta.env.VITE_API_URL;

export type Line = { n: number; request: string; status: number };
export const journal: Line[] = [];

function write(request: string, status: number) {
  journal.push({ n: journal.length + 1, request, status });
  window.dispatchEvent(new Event("journal"));
}

export async function send(path: string, init: RequestInit): Promise<Response> {
  const line = init.method + " " + path;
  try {
    const res = API ? await fetch(API + path, init) : await demo(path, init);
    write(line, res.status);
    return res;
  } catch (e) {
    write(line, 0); // сервер не ответил
    throw e;
  }
}
