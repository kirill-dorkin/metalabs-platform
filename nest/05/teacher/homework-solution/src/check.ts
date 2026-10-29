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
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


// успех: { data } → «data: …»; ошибка — как есть
const wrapped: Pick = (d) =>
  d && "data" in d ? "data: " + (Array.isArray(d.data) ? (typeof d.data[0] === "string" ? d.data.join("; ") : d.data.length + " шт.") : d.data?.usd ? "USD " + d.data.usd + " · расчётов: " + d.data.calls : JSON.stringify(d.data))
  : JSON.stringify(d);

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

  const key = { "x-api-key": "secret" };
  await show("GET", "/orders", undefined, wrapped);
  await show("GET", "/orders", undefined, wrapped, key);
  await show("GET", "/health", undefined, wrapped);
  await show("GET", "/rates", undefined, wrapped);
  await show("GET", "/rates", undefined, wrapped);
  await show("GET", "/boom", undefined, wrapped);
  await show("GET", "/orders/x", undefined, wrapped, key);
  await show("GET", "/errors", undefined, wrapped);

  await app.close();
}
main();
