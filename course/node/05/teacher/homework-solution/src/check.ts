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

const KEY = { "x-api-key": "dev-secret" };
const booking: Pick = (d, res) => (d.fields || d.error ? plain(d, res) : d.name + " · " + d.time);

await showHeaders("OPTIONS", "/bookings", ["access-control-allow-origin"], { Origin: "http://localhost:5173", "Access-Control-Request-Method": "POST" });
await showHeaders("GET", "/bookings", ["access-control-allow-origin"], { Origin: "https://evil.example" });
await show("POST", "/bookings", { name: "Айпери", guests: 4, time: "19:00" });
await show("POST", "/bookings", { name: "", guests: 12, time: "25:99" }, plain, KEY);
await show("POST", "/bookings", { name: "Айпери", guests: 4, time: "19:00" }, booking, KEY);
await show("POST", "/bookings", { name: "Нурлан", guests: 2, time: "19:00" }, booking, KEY);
await show("GET", "/bookings?time=19:00");
await show("GET", "/bookings?guests=abc");
await show("DELETE", "/bookings/abc", undefined, plain, KEY);
await show("DELETE", "/bookings/1", undefined, plain, KEY);
await show("POST", "/bookings", "{oops", plain, KEY);
await show("GET", "/boom");
await show("GET", "/nope");

server.close();
