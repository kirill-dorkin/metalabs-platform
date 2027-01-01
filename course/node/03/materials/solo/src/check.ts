// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — поднимает ваше приложение на свободном порту, отправляет
// запросы по шагам ТЗ и печатает ответы. Сравните строки с «Проверка:» в app.ts.
// Пока шаг не сделан, в его строке будет 404: это нормально.
import type { AddressInfo } from "node:net";
import { createApp } from "./app";

const server = createApp().listen(0);
await new Promise<void>((ok) => server.once("listening", ok));
const base = "http://localhost:" + (server.address() as AddressInfo).port;

type Pick = (data: any, res: Response) => string;
const plain: Pick = (d) => (Array.isArray(d) ? d.length + " шт." : d?.error ?? d?.title ?? d?.text ?? JSON.stringify(d));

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
  // маршрута нет: Express отвечает целой HTML-страницей, печатаем её коротко
  if (res.status === 404 && type.includes("text/html")) summary = "такого маршрута пока нет";
  console.log(method + " " + path + " → " + res.status + (summary ? " · " + summary : ""));
}

const todo: Pick = (d) => d.error ?? d.text + (d.done ? " ✓" : "");

await show("GET", "/todos");
await show("GET", "/todos?done=true");
await show("POST", "/todos", { text: "Позвонить маме" }, todo);
await show("POST", "/todos", {}, todo);
await show("PATCH", "/todos/3", { done: true }, todo);
await show("PUT", "/todos/1", { text: "Купить батон", done: false }, todo);
await show("PUT", "/todos/1", { text: "X" }, todo);
await show("DELETE", "/todos/2");
await show("GET", "/todos/2", undefined, todo);
await show("GET", "/todos/1", undefined, todo);
await show("GET", "/todos");
await show("GET", "/todos?done=true");

server.close();
