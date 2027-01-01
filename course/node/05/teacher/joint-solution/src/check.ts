// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — поднимает ваше приложение на свободном порту, отправляет
// запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в app.ts.
import type { AddressInfo } from "node:net";
import { createApp } from "./app";

const server = createApp().listen(0);
await new Promise<void>((ok) => server.once("listening", ok));
const base = "http://localhost:" + (server.address() as AddressInfo).port;

type Pick = (data: any, res: Response) => string;
// ошибки валидации: { error, fields: { поле: текст } } → «поле: текст; поле: текст»
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.fields ? Object.entries(d.fields).map(([k, v]) => k + ": " + v).join("; ")
  : d?.error ?? d?.title ?? d?.name ?? JSON.stringify(d);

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

async function showHeaders(method: string, path: string, names: string[], headers: Record<string, string> = {}) {
  const res = await fetch(base + path, { method, headers });
  console.log(method + " " + path + " → " + res.status + " · " + names.map((n) => n + ": " + res.headers.get(n)).join(" · "));
}

await show("POST", "/menu", "{oops");
await show("POST", "/menu", { title: "Ф", price: -5 });
await show("POST", "/menu", { title: "  Флэт уайт ", price: 260 });
await show("GET", "/menu?max=abc");
await show("GET", "/menu?max=250");
await show("GET", "/menu/abc");
await show("GET", "/menu/9");
await show("POST", "/menu", { title: "x".repeat(2000), price: 1 });
await showHeaders("GET", "/menu", ["x-content-type-options", "x-powered-by"]);
await show("POST", "/menu", { title: "Какао", price: 200 });
await show("POST", "/menu", { title: "Мокко", price: 290 });

server.close();
