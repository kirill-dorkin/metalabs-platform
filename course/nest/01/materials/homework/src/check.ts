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
  const app = await NestFactory.create(AppModule, { logger: ["error"] });
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const cat: Pick = (d, res) => (d.statusCode ? plain(d, res) : d.name + " /" + d.slug);
  await show("GET", "/");
  await show("GET", "/categories");
  await show("GET", "/categories/2", undefined, cat);
  await show("GET", "/categories/9", undefined, cat);
  await show("GET", "/categories/x");
  await show("GET", "/categories?q=до");
  await show("GET", "/categories?q=ПОД");
  await show("GET", "/categories?q=спорт");
  await show("POST", "/categories", { name: "Игры", slug: "games" }, cat);
  await show("GET", "/categories/6", undefined, cat);
  await show("POST", "/categories", { name: "Ещё игры", slug: "games" }, cat);
  await show("POST", "/categories", { name: "", slug: "food" }, cat);
  await show("POST", "/categories", { name: "Еда", slug: "" }, cat);
  await show("GET", "/categories/stats", undefined, (d) => JSON.stringify(d));
  // бонус: PATCH и DELETE
  await show("PATCH", "/categories/6", { name: "Настольные игры" }, cat);
  await show("DELETE", "/categories/1");
  await show("DELETE", "/categories/1");
  await show("GET", "/categories");

  await app.close();
}
main();
