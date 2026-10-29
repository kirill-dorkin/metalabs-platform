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


const page: Pick = (d) => (d?.items ? "стр. " + d.page + "/" + d.pages + " · " + d.items.map((x: any) => x.title).join(", ") + " (из " + d.total + ")" : plain(d, undefined as any));
const movie: Pick = (d) => (d?.reviews ? d.title + " · отзывов: " + d.reviews.length + " · в избранном: " + d._count.favorites : d?.year ? "#" + d.id + " " + d.title : plain(d, undefined as any));
const titles: Pick = (d) => (Array.isArray(d) ? d.map((f: any) => f.movie.title).join(", ") || "пусто" : plain(d, undefined as any));
const raw: Pick = (d) => JSON.stringify(d);
const fav: Pick = (d) => (d?.user ? d.user + ": " + d.count + " в избранном" : plain(d, undefined as any));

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
  await show("POST", "/movies", { title: "Белый пароход", year: 1976, genre: "drama" }, movie);
  await show("POST", "/movies", { title: "Мульти-пульти", year: 2015, genre: "cartoon" }, movie);
  await show("POST", "/movies", { title: "Джамиля", year: 1969, genre: "drama" }, movie);
  await show("GET", "/movies", undefined, page);
  await show("GET", "/movies?genre=drama&page=2&limit=1", undefined, page);
  await show("POST", "/movies/1/reviews", { author: "Айпери", rating: 5, text: "Классика!" }, (d) => "отзыв #" + d.id);
  await show("POST", "/movies/1/reviews", { author: "Бекзат", rating: 4, text: "Красиво" }, (d) => "отзыв #" + d.id);
  await show("POST", "/movies/9/reviews", { author: "Кто-то", rating: 3, text: "?" });
  await show("GET", "/movies/1/rating", undefined, raw);
  await show("POST", "/favorites/1", undefined, fav, as("aiperi"));
  await show("POST", "/favorites/1", undefined, fav, as("aiperi"));
  await show("POST", "/favorites/2", undefined, fav, as("aiperi"));
  await show("GET", "/favorites", undefined, titles, as("aiperi"));
  await show("GET", "/movies/1", undefined, movie);
  await show("DELETE", "/movies/1");
  await show("GET", "/stats", undefined, raw);

  await app.close();
  const again = await NestFactory.create(AppModule, { logger: false });
  await again.listen(0);
  base = "http://localhost:" + (again.getHttpServer().address() as AddressInfo).port;
  console.log("— сервер перезапущен —");
  await show("GET", "/stats", undefined, raw);
  await again.close();
}
main();
