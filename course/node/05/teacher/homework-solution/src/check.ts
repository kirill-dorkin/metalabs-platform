// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api запускает ваше приложение на свободном порту, отправляет
// запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка» в TASK.ts.
import type { AddressInfo } from "node:net";

// настройки задаём снаружи, как на хостинге, и только потом открываем приложение
process.env.API_KEY = "samsa-7";
process.env.ALLOWED_ORIGINS = "http://localhost:5173,https://cafe.kg";
const { createApp } = await import("./app");

async function start() {
  const server = createApp().listen(0);
  await new Promise<void>((ok) => server.once("listening", ok));
  return { server, base: "http://localhost:" + (server.address() as AddressInfo).port };
}
let { server, base } = await start();

// новый сервер: счёт попыток и список броней с нуля
async function restart() {
  server.close();
  ({ server, base } = await start());
}

const KEY = { "x-api-key": "samsa-7" };
const FIELDS = ["id", "name", "guests", "time"];

// ответ одной строкой: список, ошибки по полям, текст ошибки или бронь
function plain(d: any): string {
  if (Array.isArray(d)) return d.length + " шт.";
  if (d?.fields) return Object.keys(d.fields).sort((a, b) => FIELDS.indexOf(a) - FIELDS.indexOf(b)).map((k) => k + ": " + [d.fields[k]].flat()[0]).join("; ");
  if (d?.error) return d.error;
  if (!d?.name) return JSON.stringify(d);
  const extra = Object.keys(d).filter((k) => !FIELDS.includes(k));
  return d.id + ". " + d.name + ", " + d.guests + " чел., " + d.time + (extra.length ? ", лишнее: " + extra.join(", ") : "");
}

async function show(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const init: RequestInit = { method, headers };
  if (body !== undefined) {
    init.headers = { ...headers, "Content-Type": "application/json" };
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  const res = await fetch(base + path, init);
  const text = await res.text();
  let summary = text;
  if ((res.headers.get("content-type") ?? "").includes("application/json")) {
    try { summary = plain(JSON.parse(text)); } catch { summary = "не JSON: " + text; }
  }
  console.log(method + " " + path + " → " + res.status + (summary ? " · " + summary : ""));
}

async function showHeaders(path: string, names: string[], headers: Record<string, string> = {}) {
  const res = await fetch(base + path, { headers });
  console.log("GET " + path + " → " + res.status + " · " + names.map((n) => n + ": " + res.headers.get(n)).join(" · "));
}

// Шаг 1
await show("GET", "/boom");
// Шаг 2
await showHeaders("/bookings", ["x-content-type-options", "x-powered-by"]);
// Шаг 3: свой сайт, второй свой сайт, чужой сайт
await showHeaders("/bookings", ["access-control-allow-origin"], { Origin: "http://localhost:5173" });
await showHeaders("/bookings", ["access-control-allow-origin"], { Origin: "https://cafe.kg" });
await showHeaders("/bookings", ["access-control-allow-origin"], { Origin: "https://evil.example" });
// Шаг 4: без ключа, с неверным ключом, чтение без ключа
await show("POST", "/bookings", { name: "Айпери", guests: 4, time: "19:00" });
await show("DELETE", "/bookings/1", undefined, { "x-api-key": "dev-secret" });
await show("GET", "/bookings");
// Шаг 5: новый сервер, 11 попыток подряд без ключа
await restart();
const got: Record<string, number> = {};
let last = "";
for (let i = 0; i < 11; i++) {
  const res = await fetch(base + "/bookings", { method: "POST" });
  got[res.status] = (got[res.status] ?? 0) + 1;
  last = await res.text();
}
try { last = plain(JSON.parse(last)); } catch { /* ответ не JSON: печатаем как есть */ }
console.log("11 раз POST /bookings → " + Object.entries(got).map(([code, n]) => code + " × " + n).join(", ") + " · " + last);
// Шаг 6: новый сервер, не JSON, потом 20 КБ
await restart();
await show("POST", "/bookings", "{oops", KEY);
await show("POST", "/bookings", { name: "x".repeat(20_000), guests: 4, time: "19:00" }, KEY);
// Шаг 7: новый сервер, всё неверно, пустое тело, нижняя граница, строка вместо числа, нецелое число
await restart();
await show("POST", "/bookings", { name: "   ", guests: 9, time: "24:00" }, KEY);
await show("POST", "/bookings", {}, KEY);
await show("POST", "/bookings", { name: "Айдай", guests: 0, time: "9:30" }, KEY);
await show("POST", "/bookings", { name: "Айдай", guests: "4", time: "23:59" }, KEY);
await show("POST", "/bookings", { name: "Айдай", guests: 2.5, time: "23:59" }, KEY);
// Шаг 8: новый сервер, пробелы и лишнее поле, занятое время, восемь гостей
await restart();
await show("POST", "/bookings", { name: "  Айпери ", guests: 4, time: "19:00", vip: true }, KEY);
await show("POST", "/bookings", { name: "Нурлан", guests: 8, time: "19:00" }, KEY);
await show("POST", "/bookings", { name: "Нурлан", guests: 8, time: "20:30" }, KEY);
// Шаг 9
await show("GET", "/bookings");
await show("GET", "/bookings?time=19:00");
await show("GET", "/bookings?guests=8");
await show("GET", "/bookings?time=19:00&guests=8");
await show("GET", "/bookings?guests=abc");
// Шаг 10
await show("DELETE", "/bookings/abc", undefined, KEY);
await show("DELETE", "/bookings/9", undefined, KEY);
await show("DELETE", "/bookings/1", undefined, KEY);
await show("POST", "/bookings", { name: "Жылдыз", guests: 2, time: "19:00" }, KEY);
// Бонус
await show("PATCH", "/bookings/3", { guests: 5 }, KEY);
await show("PATCH", "/bookings/3", { guests: 6, time: "19:00" }, KEY);
await show("PATCH", "/bookings/3", { time: "20:30" }, KEY);
await show("PATCH", "/bookings/3", { guests: 20 }, KEY);
await show("PATCH", "/bookings/9", { guests: 2 }, KEY);

server.close();
