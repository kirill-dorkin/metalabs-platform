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


// массив печатаем как есть: ["Кофе","Орехи"]. Строка вместо массива будет без скобок
const list: Pick = (d) => (Array.isArray(d) ? JSON.stringify(d) : plain(d, undefined as any));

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

  await show("GET", "/orders");
  await show("GET", "/stats");
  await show("GET", "/stats/low-stock", undefined, list);
  await show("GET", "/stats/revenue");
  await show("GET", "/stats/unsold", undefined, list);
  await show("POST", "/orders", { productId: 2, qty: 2 }, (d) => "заказ #" + d.id);
  await show("GET", "/stats/unsold", undefined, list);
  await show("GET", "/stats");
  await show("GET", "/stats/revenue");
  // бонус: самый популярный товар
  await show("GET", "/stats/top");

  await app.close();
}
main();
