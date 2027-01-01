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


const author: Pick = (d) => (d?.books ? d.name + " · книг: " + d.books.length + " · " + d.books.map((b: any) => b.title).join(", ") : d?.name ? "#" + d.id + " " + d.name : plain(d, undefined as any));
const book: Pick = (d) => (d?.year ? "#" + d.id + " " + d.title + " · " + d.year + " · " + (d.available ? "есть" : "выдана") : plain(d, undefined as any));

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
  await show("POST", "/authors", { name: "Айтматов" }, author);
  await show("POST", "/authors", { name: "Булгаков" }, author);
  await show("GET", "/authors/99", undefined, author);
  await show("POST", "/books", { title: "Джамиля", year: 1958, authorId: 1 }, book);
  await show("POST", "/books", { title: "Джамиля", year: 1958, authorId: 1 }, book);
  await show("POST", "/books", { title: "Сказки", year: 2000, authorId: 7 }, book);
  await show("POST", "/books", { title: "Белый пароход", year: 1970, authorId: 1 }, book);
  await show("POST", "/books", { title: "Мастер и Маргарита", year: 1967, authorId: 2 }, book);
  await show("GET", "/authors/1", undefined, author);
  await show("PATCH", "/books/2", { available: false }, book);
  await show("PATCH", "/books/99", { available: false }, book);
  await show("GET", "/books?available=true");
  await show("DELETE", "/authors/2");

  await app.close();
  const again = await NestFactory.create(AppModule, { logger: false });
  await again.listen(0);
  base = "http://localhost:" + (again.getHttpServer().address() as AddressInfo).port;
  console.log("— сервер перезапущен —");
  await show("GET", "/books");
  await again.close();
}
main();
