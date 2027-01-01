// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — поднимает ваш сервер на свободном порту, отправляет запросы
// по шагам ТЗ и печатает ответы. Сравните строки с «Проверка:» в server.ts.
// Пока шаг не сделан, его строка будет другой (обычно 404) — это нормально.
import type { AddressInfo } from "node:net";
import { createAppServer } from "./server";

const server = createAppServer();
await new Promise<void>((ok) => server.listen(0, ok));
const base = "http://localhost:" + (server.address() as AddressInfo).port;

type Pick = (data: any, res: Response) => string;
const plain: Pick = (d) => (Array.isArray(d) ? d.length + " шт." : d?.error ?? d?.title ?? JSON.stringify(d));

async function show(method: string, path: string, body?: unknown, pick: Pick = plain) {
  const init: RequestInit = { method };
  if (body !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  const res = await fetch(base + path, init);
  const type = res.headers.get("content-type") ?? "";
  const text = await res.text();
  let summary = text;
  if (type.includes("application/json")) {
    try { summary = pick(JSON.parse(text), res); } catch { summary = "не JSON: " + text; }
  }
  console.log(method + " " + path + " → " + res.status + (summary ? " · " + summary : ""));
}

const withType: Pick = (d, res) => (res.headers.get("content-type") ?? "").split(";")[0] + " · " + plain(d, res);
const note: Pick = (d) => d.error ?? d.text + (d.done ? " ✓" : "");
const total: Pick = (d, res) => plain(d, res) + " · X-Total-Count: " + res.headers.get("x-total-count");

await show("GET", "/notes", undefined, total);
await show("POST", "/notes", { text: "Купить хлеб" }, note);
await show("POST", "/notes", {}, note);
await show("POST", "/notes", { text: "  ок  " }, note);
await show("GET", "/notes/2", undefined, note);
await show("PATCH", "/notes/2", { done: true }, note);
await show("DELETE", "/notes/1");
await show("GET", "/notes/1", undefined, note);
await show("GET", "/notes", undefined, total);

server.close();
