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

await show("GET", "/");
await show("GET", "/menu", undefined, withType);
await show("GET", "/nope");
await show("GET", "/menu/2");
await show("GET", "/menu/9");
await show("GET", "/menu?max=250", undefined, withType);
await show("POST", "/orders", { drinkId: 1, qty: 2 }, (d) => "заказ " + d.id + ": " + d.drink + " × " + d.qty);
await show("POST", "/orders", { drinkId: 1 });
await show("POST", "/orders", "{oops");
await show("DELETE", "/menu");

server.close();
