// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — ОЧИЩАЕТ базу, собирает проект, поднимает приложение на свободном порту,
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


const category: Pick = (d) => (d?.slug ? "#" + d.id + " " + d.name + " /" + d.slug : plain(d, undefined as any));
const product: Pick = (d) => (d?.price !== undefined ? "#" + d.id + " " + d.title + " · " + d.price + " сом · " + (d.category ? d.category.name : "кат. " + d.categoryId) : plain(d, undefined as any));
const counts: Pick = (d) => (Array.isArray(d) ? d.map((c: any) => c.name + " (" + c._count?.products + ")").join(", ") : plain(d, undefined as any));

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
  await show("POST", "/categories", { name: "Напитки", slug: "drinks" }, category);
  await show("POST", "/categories", { name: "Ещё напитки", slug: "drinks" }, category);
  await show("POST", "/categories", { name: "Снеки", slug: "snacks" }, category);
  await show("POST", "/products", { title: "Чай", price: 60, categoryId: 1 }, product);
  await show("POST", "/products", { title: "Мяч", price: 500, categoryId: 9 }, product);
  await show("POST", "/products", { title: "Кофе", price: 120, categoryId: 1 }, product);
  await show("POST", "/products", { title: "Чипсы", price: 80, categoryId: 2 }, product);
  await show("GET", "/products?categoryId=1");
  await show("GET", "/products/1", undefined, product);
  await show("GET", "/products/99", undefined, product);
  await show("GET", "/categories", undefined, counts);

  // перезапуск сервера: память пропала, а база — нет
  await app.close();
  const again = await NestFactory.create(AppModule, { logger: false });
  await again.listen(0);
  base = "http://localhost:" + (again.getHttpServer().address() as AddressInfo).port;
  console.log("— сервер перезапущен —");
  await show("GET", "/products");
  await again.close();
}
main();
