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


// список со страницами: { items, total, page, pages } → «стр. 1/2 · Чай, Кофе, Сок (из 6)»
const page: Pick = (d) =>
  d?.items ? "стр. " + d.page + "/" + d.pages + " · " + d.items.map((x: any) => x.title ?? x.name).join(", ") + " (из " + d.total + ")"
  : plain(d, undefined as any);
// товар: «Вафли · 95 сом · 20 шт.»
const product: Pick = (d) => (d?.price !== undefined && d?.stock !== undefined ? d.title + " · " + d.price + " сом · " + d.stock + " шт." : plain(d, undefined as any));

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

  await show("GET", "/products", undefined, page);
  await show("GET", "/products?page=2", undefined, page);
  await show("GET", "/products?page=abc", undefined, page);
  await show("GET", "/products?page=2&limit=4", undefined, page);
  await show("GET", "/products?sort=price&limit=2", undefined, page);
  await show("GET", "/products?sort=-price&limit=2", undefined, page);
  await show("GET", "/products?sort=color", undefined, page);
  await show("GET", "/products?category=snacks", undefined, page);
  await show("GET", "/products?inStock=true", undefined, page);
  await show("GET", "/products?inStock=да", undefined, page);
  await show("GET", "/products/4", undefined, product);
  await show("GET", "/products/99");
  await show("POST", "/products", { title: "Вафли", category: "snacks", price: 95, stock: 20 }, product);
  await show("POST", "/products", { title: "Вафли" });
  await show("PUT", "/products/7", { title: "Вафли шоколадные", category: "desserts", price: 110, stock: 15 }, product);
  await show("PUT", "/products/7", { price: 120 });
  await show("PATCH", "/products/7", { stock: 0 }, product);
  await show("DELETE", "/products/7");
  await show("GET", "/products/7");

  await app.close();
}
main();
