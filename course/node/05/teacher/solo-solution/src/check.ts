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

const KEYS = ["x-content-type-options"];
const publicList: Pick = (d, res) => plain(d, res) + (d.some((x: object) => "email" in x) ? " · с email ✗" : " · без email ✓");

await show("POST", "/feedback", {});
await show("POST", "/feedback", { name: "Айпери", email: "aiperi", message: "Коротко", rating: 7 });
await show("POST", "/feedback", { name: "Айпери", email: "aiperi@mail.kg", message: "<b>Отлично</b>, спасибо!!", rating: 5 });
await show("POST", "/feedback", { name: "Бот", email: "bot@spam.com", message: "Купите наши товары!", rating: 5, website: "spam.com" });
await show("GET", "/feedback", undefined, publicList);
await show("GET", "/feedback/1", undefined, (d) => d.error ?? d.message);
await show("GET", "/feedback/9");
await show("POST", "/feedback", { name: "Нурлан", email: "nurlan@mail.kg", message: "Всё понравилось, спасибо", rating: 4 });
await show("POST", "/feedback", { name: "Мира", email: "mira@mail.kg", message: "Хочу оставить ещё отзыв", rating: 5 });
await showHeaders("GET", "/feedback", KEYS);

server.close();
