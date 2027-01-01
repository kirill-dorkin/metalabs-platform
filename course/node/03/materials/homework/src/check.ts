// ═══ Проверка API: готовый файл, не меняйте ═══
// npm run check:api поднимает ваше приложение на свободном порту, отправляет
// запросы по шагам ТЗ и печатает ответы. Сравните строки с «Проверка:» в app.ts.
// Пока шаг не сделан, его строка будет другой (обычно 404), это нормально.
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
  console.log(method + " " + path + " → " + res.status + (summary ? " · " + summary : ""));
}

const note: Pick = (d) => d.error ?? d.id + ". " + d.text + " #" + d.tag;
const page: Pick = (d, res) => d.error ?? d.length + " шт. · первая: " + d[0]?.text + " · всего: " + res.headers.get("x-total-count");

await show("GET", "/api/nope");
await show("GET", "/api/notes");
await show("GET", "/api/notes?tag=учёба");
await show("GET", "/api/notes?tag=работа");
await show("GET", "/api/notes?q=ПО");
await show("GET", "/api/notes?tag=учёба&q=по");
await show("GET", "/api/notes/3");
await show("GET", "/api/notes/9");
await show("POST", "/api/notes", { text: "Сдать ДЗ", tag: "учёба" }, note);
await show("POST", "/api/notes", { text: "Без тега" }, note);
await show("POST", "/api/notes", { text: "   ", tag: "дом" }, note);
await show("POST", "/api/notes", { text: "Пустой тег", tag: "  " }, note);
await show("PATCH", "/api/notes/6", { id: 50, tag: "срочно" }, note);
await show("GET", "/api/notes?tag=срочно");
await show("PATCH", "/api/notes/9", { tag: "срочно" }, note);
await show("DELETE", "/api/notes/1");
await show("DELETE", "/api/notes/1");
await show("POST", "/api/notes", { text: "Купить хлеб", tag: "дом" }, note);
await show("GET", "/api/notes?page=2&limit=2", undefined, page);
await show("GET", "/api/notes?tag=учёба&limit=1", undefined, page);
// бонус
await show("GET", "/api/tags", undefined, (d) => JSON.stringify(d));
await show("GET", "/api/notes?sort=text", undefined, page);
await show("GET", "/api/notes", undefined, page);

server.close();
