// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api собирает проект, поднимает приложение на свободном порту,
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

// список со страницами: { items, total, page, pages } → «стр. 1/2 · Чай, Сок (из 3)»
const page: Pick = (d, res) =>
  d?.items ? "стр. " + d.page + "/" + d.pages + " · " + (d.items.map((x: any) => x.title).join(", ") || "пусто") + " (из " + d.total + ")"
  : plain(d, res);
// список: названия; категория: «№2 Снеки /snacks · видна»; товар: «№6 Торт · 300 сом · кат. 3»
const names: Pick = (d, res) => (Array.isArray(d) ? d.map((x: any) => x.name ?? x.title).join(", ") : plain(d, res));
const category: Pick = (d, res) => (d?.slug ? "№" + d.id + " " + d.name + " /" + d.slug + " · " + (d.visible ? "видна" : "скрыта") : plain(d, res));
const product: Pick = (d, res) => (d?.categoryId ? "№" + d.id + " " + d.title + " · " + d.price + " сом · кат. " + d.categoryId : plain(d, res));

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

  // шаг 1
  await show("DELETE", "/products/4");
  await show("DELETE", "/products/4");
  // шаг 2
  await show("GET", "/categories?sort=name", undefined, names);
  await show("GET", "/categories", undefined, names);
  await show("GET", "/categories?sort=color", undefined, names);
  // шаг 3
  await show("PUT", "/categories/4", { name: "Фрукты и ягоды", slug: "fruits", visible: false }, category);
  await show("PUT", "/categories/4", { name: "Фрукты и ягоды", slug: "fruits" }, category);
  await show("PUT", "/categories/4", { name: "Вода", slug: "drinks", visible: true }, category);
  // шаг 4
  await show("PATCH", "/categories/4", { id: 99, slug: "berries", visible: true }, category);
  await show("PATCH", "/categories/4", { visible: false }, category);
  await show("PATCH", "/categories/4", { slug: "drinks" }, category);
  // шаг 5
  await show("GET", "/categories/1/products", undefined, page);
  await show("GET", "/categories/1/products?page=2", undefined, page);
  await show("GET", "/categories/1/products?limit=3", undefined, page);
  await show("GET", "/categories/3/products", undefined, page);
  await show("GET", "/categories/9/products", undefined, page);
  // шаг 6
  await show("POST", "/categories/3/products", { title: "Торт", price: 300, categoryId: 1 }, product);
  await show("POST", "/categories/3/products", { title: "Пирог", price: -5 }, product);
  await show("POST", "/categories/3/products", { price: 100 }, product);
  await show("POST", "/categories/9/products", { title: "Пирог", price: 100 }, product);
  // шаг 7
  await show("DELETE", "/categories/1");
  await show("DELETE", "/categories/4");
  await show("DELETE", "/categories/4");
  // бонус
  await show("GET", "/products?cheap=true", undefined, names);
  await show("GET", "/products?cheap=false", undefined, names);
  await show("GET", "/products", undefined, names);
  await show("GET", "/categories/stats");

  await app.close();
}
main();
