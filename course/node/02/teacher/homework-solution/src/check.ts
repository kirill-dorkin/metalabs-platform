// ═══ Проверка API: готовый файл, не меняйте ═══
// npm run check:api поднимает ваш сервер на свободном порту, отправляет запросы
// по шагам ТЗ и печатает ответы. Сравните строки с «Проверка:» в server.ts.
// Пока шаг не сделан, его строка будет другой (обычно 404), это нормально.
// Проверка молчит и не заканчивается: сервер на какой-то запрос не ответил (нет res.end).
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

const json: Pick = (d) => d.error ?? JSON.stringify(d);

async function showHeader(method: string, path: string, header: string) {
  const res = await fetch(base + path, { method });
  console.log(method + " " + path + " → " + res.status + " · " + header + ": " + res.headers.get(header));
}

// шаг 1
await show("GET", "/nope");
// шаг 2
await show("GET", "/echo?text=Привет");
// шаг 3
await show("GET", "/echo");
await show("GET", "/echo?text=");
// шаг 4
await show("GET", "/reverse?text=Node");
await show("GET", "/reverse");
// шаг 5
await show("GET", "/repeat?text=ab&times=3");
await show("GET", "/repeat?text=a&times=10");
await show("GET", "/repeat?text=ab&times=11");
await show("GET", "/repeat?text=ab&times=0");
await show("GET", "/repeat?text=ab&times=два");
await show("GET", "/repeat?text=ab");
await show("GET", "/repeat?times=3");
// шаг 6
await show("POST", "/echo", { a: 1 }, json);
await show("POST", "/echo", { city: "Ош" }, json);
// шаг 7
await show("POST", "/echo", "{oops", json);
await show("POST", "/echo", "", json);
await show("GET", "/echo?text=Работаю");
// шаг 8
await showHeader("GET", "/reverse?text=x", "x-server");
await showHeader("GET", "/nope", "x-server");
await showHeader("POST", "/echo", "x-server");
// шаг 9
await show("DELETE", "/echo", undefined, json);
await show("DELETE", "/reverse?text=ab", undefined, json);
// шаг 10
await show("GET", "/stats", undefined, json);
await show("GET", "/stats", undefined, json);
// бонус
await show("GET", "/letters?text=Банан", undefined, json);

server.close();
