// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — поднимает ваше приложение на свободном порту, отправляет
// запросы по шагам ТЗ и печатает ответы. Сравните строки с «Проверка:» в app.ts.
// Пока шаг не сделан, в его строке будет «404 · такого маршрута пока нет»: это нормально.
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

const priced: Pick = (d) => d.error ?? d.title + " — " + d.price;

await show("GET", "/");
await show("GET", "/menu");
await show("GET", "/menu/2");
await show("GET", "/menu/9");
await show("GET", "/menu?max=250");
await show("POST", "/menu", { title: "Флэт уайт", price: 260 });
await show("POST", "/menu", { title: "", price: 200 });
await show("POST", "/menu", { title: "Чай", price: -5 });
await show("PATCH", "/menu/4", { price: 270 }, priced);
await show("GET", "/menu/4", undefined, priced);
await show("DELETE", "/menu/4");
await show("GET", "/menu");
await show("GET", "/nope");

server.close();
