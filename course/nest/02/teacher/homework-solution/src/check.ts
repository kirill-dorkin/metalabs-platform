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
// список категорий — имена; категория — «Снеки /snacks»; товар — «Торт · 300 сом · кат. 3»
const names: Pick = (d) => (Array.isArray(d) ? d.map((c: any) => c.name).join(", ") : plain(d, undefined as any));
const category: Pick = (d) => (d?.slug ? d.name + " /" + d.slug : plain(d, undefined as any));
const product: Pick = (d) => (d?.categoryId ? d.title + " · " + d.price + " сом · кат. " + d.categoryId : plain(d, undefined as any));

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

  await show("GET", "/categories", undefined, names);
  await show("GET", "/categories?sort=name", undefined, names);
  await show("GET", "/categories/2", undefined, category);
  await show("GET", "/categories/9", undefined, category);
  await show("POST", "/categories", { name: "Игры", slug: "games" }, category);
  await show("POST", "/categories", { name: "Игрушки", slug: "games" }, category);
  await show("POST", "/categories", { name: "Без slug" }, category);
  await show("PUT", "/categories/4", { name: "Настольные игры", slug: "board-games" }, category);
  await show("PUT", "/categories/4", { name: "Только имя" }, category);
  await show("PATCH", "/categories/4", { slug: "drinks" }, category);
  await show("PATCH", "/categories/4", { name: "Настолки" }, category);
  await show("GET", "/categories/stats");
  await show("GET", "/categories/1/products", undefined, page);
  await show("GET", "/categories/1/products?page=2", undefined, page);
  await show("GET", "/categories/9/products", undefined, page);
  await show("POST", "/categories/3/products", { title: "Торт", price: 300 }, product);
  await show("POST", "/categories/3/products", { title: "Пирог", price: 0 }, product);
  await show("DELETE", "/categories/1");
  await show("DELETE", "/categories/4");
  await show("DELETE", "/products/6");
  await show("GET", "/categories/stats");

  await app.close();
}
main();
