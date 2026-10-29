// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — собирает проект, поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.error?.message ? d.error.message
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


// заголовки ответа и «сырые» ответы
const withId: Pick = (d, res) => plain(d, res) + " · запрос #" + (res.headers.get("x-request-id") ?? "—");
const timed: Pick = (d, res) => plain(d, res) + " · X-Response-Time " + (res.headers.get("x-response-time") ? "✓" : "нет");
const steps: Pick = (d) => (Array.isArray(d) ? d.join(" → ") : JSON.stringify(d));
const raw: Pick = (d) => JSON.stringify(d);

let base = "";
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

async function main() {
  const app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;

  await show("GET", "/products", undefined, withId);
  await show("POST", "/products", { title: "Вафли", price: 95 });
  await show("POST", "/products", { title: "Вафли", price: 95 }, plain, { "x-api-key": "12345" });
  await show("POST", "/products", { title: "Вафли", price: 95 }, plain, { "x-api-key": "secret" });
  await show("GET", "/products/2", undefined, timed);
  await show("GET", "/products/0");
  await show("GET", "/products/abc");
  await show("GET", "/trace", undefined, steps);
  await show("GET", "/products/2");
  await show("GET", "/trace", undefined, steps);
  await show("GET", "/products/99", undefined, raw);

  await app.close();
}
main();
