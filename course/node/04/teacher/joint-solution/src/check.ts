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

await show("GET", "/menu");
await show("GET", "/menu/9");
await show("POST", "/menu", { title: "Флэт уайт", price: 260 });
await show("POST", "/menu", { title: "Чай" }, plain, KEY);
await show("POST", "/menu", { title: "Флэт уайт", price: 260 }, plain, KEY);
await show("GET", "/boom");
await show("GET", "/menu?max=250");
await show("GET", "/nope");

server.close();
