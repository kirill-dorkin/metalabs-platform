// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту,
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


const titles: Pick = (d) => (Array.isArray(d) ? d.length + " шт." + (d.length ? " · " + d.map((t: any) => t.title).join(", ") : "") : plain(d, undefined as any));
const task: Pick = (d) => (d?.title ? "#" + d.id + " " + d.title + " · приоритет " + d.priority + (d.done ? " · готово" : "") : plain(d, undefined as any));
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
  await show("GET", "/tasks", undefined, titles);
  await show("GET", "/tasks?done=false", undefined, titles);
  await show("GET", "/tasks?sort=priority", undefined, titles);
  await show("POST", "/tasks", { title: "Купить молоко", priority: 3 }, task);
  await show("POST", "/tasks", { title: "", priority: 5 }, task);
  await show("PATCH", "/tasks/5", { done: true }, task);
  await show("PATCH", "/tasks/42", { done: true }, task);
  await show("DELETE", "/tasks/done", undefined, raw);
  await show("GET", "/tasks", undefined, titles);
  await show("POST", "/tasks/complete-all", undefined, raw);
  await show("GET", "/tasks?done=false", undefined, titles);

  await app.close();
}
main();
