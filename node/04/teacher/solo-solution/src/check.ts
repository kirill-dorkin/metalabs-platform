// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — поднимает ваше приложение на свободном порту, отправляет
// запросы по шагам ТЗ и печатает ответы. Строки «[лог]» и «[ошибка]» печатает
// ваш сервер, остальные — эта проверка. Сравните с «Проверка:» в app.ts.
import type { AddressInfo } from "node:net";
import { createApp } from "./app";

const server = createApp().listen(0);
await new Promise<void>((ok) => server.once("listening", ok));
const base = "http://localhost:" + (server.address() as AddressInfo).port;
const KEY = { "x-api-key": "secret" };

type Pick = (data: any, res: Response) => string;
const plain: Pick = (d) => (Array.isArray(d) ? d.length + " шт." : d?.error ?? d?.title ?? d?.text ?? JSON.stringify(d));

async function show(method: string, path: string, body?: unknown, pick: Pick = plain, headers: Record<string, string> = {}) {
  const init: RequestInit = { method, headers: { ...headers } };
  if (body !== undefined) {
    init.headers = { ...headers, "Content-Type": "application/json" };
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

const withId: Pick = (d, res) => plain(d, res) + " · X-Request-Id: " + res.headers.get("x-request-id");
const todo: Pick = (d) => d.error ?? d.text + (d.done ? " ✓" : "");

await show("GET", "/todos", undefined, withId);
await show("GET", "/todos/5", undefined, withId);
await show("POST", "/todos", { text: "" }, todo);
await show("POST", "/todos", { text: "Позвонить маме" }, todo);
await show("PATCH", "/todos/3/done", undefined, todo);
await show("DELETE", "/todos/1");
await show("GET", "/todos?done=true");
await show("GET", "/todos/stats", undefined, (d) => JSON.stringify(d));

server.close();
