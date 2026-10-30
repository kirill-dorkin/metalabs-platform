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
const json: Pick = (d) => d.error ?? JSON.stringify(d);

async function showHeader(method: string, path: string, header: string) {
  const res = await fetch(base + path, { method });
  console.log(method + " " + path + " → " + res.status + " · " + header + ": " + res.headers.get(header));
}

await show("GET", "/echo?text=Привет");
await show("GET", "/echo");
await show("GET", "/upper?text=hello");
await show("GET", "/reverse?text=Node");
await show("GET", "/repeat?text=ab&times=3");
await show("GET", "/repeat?text=ab&times=99");
await show("POST", "/echo", { a: 1 }, json);
await show("POST", "/echo", "{oops", json);
await showHeader("GET", "/upper?text=x", "access-control-allow-origin");
await showHeader("OPTIONS", "/echo", "access-control-allow-methods");
await show("GET", "/stats", undefined, json);
await show("GET", "/nope", undefined, json);

server.close();
