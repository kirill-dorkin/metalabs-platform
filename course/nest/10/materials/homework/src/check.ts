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


const stock: Pick = (d) => (Array.isArray(d) && d[0]?.stock !== undefined ? d.map((p: any) => p.title + " (" + p.stock + ")").join(", ") : plain(d, undefined as any));
const cart: Pick = (d) => (d?.items !== undefined && d?.total !== undefined && !d.id ? "корзина: " + d.items + " поз. · " + d.total + " сом" : plain(d, undefined as any));
const order: Pick = (d) => (d?.status ? "Заказ #" + d.id + " · " + (d.discount ? d.total + d.discount + " − " + d.discount + " = " : "") + d.total + " сом · " + d.status : plain(d, undefined as any));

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
  const as = (user: string) => ({ "x-user": user });
  await show("POST", "/cart", { productId: 1, qty: 2 }, cart, as("aiperi"));
  await show("POST", "/cart", { productId: 1, qty: 1 }, cart, as("aiperi"));
  await show("POST", "/cart", { productId: 2, qty: 1 }, cart, as("aiperi"));
  await show("POST", "/checkout", {}, order, as("bek"));
  await show("POST", "/checkout", { promo: "WRONG" }, order, as("aiperi"));
  await show("GET", "/products", undefined, stock);
  await show("GET", "/cart", undefined, cart, as("aiperi"));
  await show("POST", "/checkout", { promo: "SALE10" }, order, as("aiperi"));
  await show("GET", "/cart", undefined, cart, as("aiperi"));
  await show("GET", "/products", undefined, stock);
  await show("POST", "/cart", { productId: 2, qty: 5 }, cart, as("bek"));
  await show("POST", "/checkout", {}, order, as("bek"));
  await show("PATCH", "/orders/1/status", { status: "paid" }, order);
  await show("PATCH", "/orders/1/status", { status: "new" }, order);
  await show("POST", "/cart", { productId: 3, qty: 1 }, cart, as("mira"));
  await show("POST", "/checkout", { promo: "SALE10" }, order, as("mira"));
  await show("GET", "/orders", undefined, plain, as("aiperi"));

  await app.close();
}
main();
