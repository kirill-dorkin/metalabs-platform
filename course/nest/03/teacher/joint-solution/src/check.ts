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


// товар — «Чай · 60 сом · 38 шт.»; заказ — «Заказ #1: Чай × 2 = 120 сом»; журнал — строки через «; »
const product: Pick = (d) => (d?.stock !== undefined ? d.title + " · " + d.price + " сом · " + d.stock + " шт." : plain(d, undefined as any));
const order: Pick = (d) => (d?.total !== undefined ? "Заказ #" + d.id + ": " + d.title + " × " + d.qty + " = " + d.total + " сом" : plain(d, undefined as any));
const lines: Pick = (d) => (Array.isArray(d) ? d.join("; ") : plain(d, undefined as any));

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

  await show("POST", "/orders", { productId: 1, qty: 2 }, order);
  await show("GET", "/products/1", undefined, product);
  await show("POST", "/orders", { productId: 2, qty: 1 }, order);
  await show("POST", "/orders", { productId: 99, qty: 1 }, order);
  await show("GET", "/");
  await show("POST", "/orders", { productId: 1, qty: 9 }, order);
  await show("GET", "/logs", undefined, lines);
  await show("POST", "/orders", { productId: 3, qty: 3 }, order);
  await show("GET", "/orders");

  await app.close();
}
main();
