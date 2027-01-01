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
// книга: «Джамиля — Айтматов, 1958 · есть»
const book: Pick = (d) => (d?.author ? d.title + " — " + d.author + ", " + d.year + " · " + (d.available ? "есть" : "выдана") : plain(d, undefined as any));
// массив книг: «Белый пароход, Джамиля»
const titles: Pick = (d) => (Array.isArray(d) ? d.map((x) => x.title).join(", ") : plain(d, undefined as any));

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

  await show("GET", "/books", undefined, page);
  await show("GET", "/books?sort=title", undefined, page);
  await show("GET", "/books?author=айтм", undefined, page);
  await show("GET", "/books?available=false", undefined, page);
  await show("GET", "/books/3", undefined, book);
  await show("GET", "/books/0", undefined, book);
  await show("GET", "/authors/Айтматов/books", undefined, titles);
  await show("GET", "/authors/Толстой/books", undefined, titles);
  await show("POST", "/books/3/loans", undefined, book);
  await show("POST", "/books/3/loans", undefined, book);
  await show("POST", "/books/9/loans", undefined, book);
  await show("POST", "/books", { title: "Пегий пёс", author: "Айтматов", year: 1977 }, book);
  await show("POST", "/books", { title: "Книга будущего", author: "Кто-то", year: 3000 }, book);
  await show("PUT", "/books/6", { title: "Пегий пёс, бегущий краем моря", author: "Айтматов", year: 1977, available: false }, book);
  await show("PUT", "/books/6", { title: "Без автора" }, book);
  await show("PATCH", "/books/2", { available: true }, book);
  await show("DELETE", "/books/6");
  await show("DELETE", "/books/6");

  await app.close();
}
main();
