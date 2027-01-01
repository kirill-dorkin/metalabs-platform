// ═══ Проверка API: готовый файл, не меняйте ═══
// npm run check:api поднимает ваше приложение на свободном порту, отправляет
// запросы по шагам ТЗ и печатает ответы. Строки «[лог]» и «[ошибка]» печатает
// ваш сервер, остальные эта проверка. Сравните их с «Проверка:» в app.ts.
// Пока шаг не сделан, его строка будет другой (обычно 404), это нормально.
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

const order: Pick = (d) => d.error ?? "заказ " + d.id + ": " + d.title + " × " + d.qty + " = " + d.total;
const stock: Pick = (d) => d.error ?? d.title + ", на складе: " + d.stock;

// шаги 1 и 2
await show("GET", "/nope");
await show("GET", "/crash");
// шаг 3
await show("GET", "/products");
await show("GET", "/products/2", undefined, stock);
await show("GET", "/products/9", undefined, stock);
// шаг 4
await show("POST", "/orders", {});
await show("POST", "/orders", { qty: 2 }, plain, KEY);
await show("POST", "/orders", { productId: 1, qty: 0 }, plain, KEY);
await show("POST", "/orders", { productId: 1, qty: 1.5 }, plain, KEY);
// шаг 5
await show("POST", "/orders", { productId: 1, qty: 2 }, order, KEY);
await show("POST", "/orders", { productId: 1, qty: 4 }, order, KEY);
await show("POST", "/orders", { productId: 1, qty: 3 }, order, KEY);
await show("GET", "/products/1", undefined, stock);
await show("POST", "/orders", { productId: 9, qty: 1 }, order, KEY);
// шаг 6
await show("GET", "/orders");
await show("GET", "/orders/2", undefined, order);
await show("GET", "/orders/9", undefined, order);
// шаг 7
await show("DELETE", "/orders/1");
await show("DELETE", "/orders/1", undefined, plain, KEY);
await show("DELETE", "/orders/1", undefined, plain, KEY);
await show("GET", "/products/1", undefined, stock);
await show("GET", "/orders");
// бонус
await show("POST", "/products/2/supply", { qty: 0 }, stock, KEY);
await show("POST", "/products/2/supply", { qty: 10 }, stock, KEY);

server.close();
