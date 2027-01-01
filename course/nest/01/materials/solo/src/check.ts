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
  const todo: Pick = (d, res) => (d.statusCode ? plain(d, res) : d.text + (d.done ? " ✓" : ""));
  await show("GET", "/todos");
  const texts: Pick = (d, res) => (Array.isArray(d) ? d.map((t) => t.text).join(", ") : plain(d, res));
  await show("GET", "/todos?done=true", undefined, texts);
  await show("GET", "/todos?done=false", undefined, texts);
  await show("GET", "/todos/1", undefined, todo);
  await show("GET", "/todos/7", undefined, todo);
  await show("POST", "/todos", { text: "Позвонить маме" }, todo);
  await show("POST", "/todos", {}, todo);
  await show("PATCH", "/todos/3", { done: true }, todo);
  await show("PATCH", "/todos/7", { done: true }, todo);
  await show("DELETE", "/todos/2");
  await show("DELETE", "/todos/7");
  await show("POST", "/todos", { text: "Полить цветы" }, (d, res) => (d.statusCode ? plain(d, res) : d.id + ". " + d.text));
  await show("GET", "/todos");

  await app.close();
}
main();
