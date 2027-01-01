// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api ОЧИЩАЕТ базу, собирает проект, поднимает приложение на свободном порту,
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

// страница списка: «стр. 1/2 · Белый пароход, Мульти-пульти (из 3)»
const page: Pick = (d, res) => (d?.items ? "стр. " + d.page + "/" + d.pages + " · " + (d.items.map((x: any) => x.title).join(", ") || "пусто") + " (из " + d.total + ")" : plain(d, res));
// фильм: «#1 Белый пароход · 1976 · drama»; карточка: название и отзывы
const movie: Pick = (d, res) => (d?.title ? "#" + d.id + " " + d.title + " · " + d.year + " · " + d.genre : plain(d, res));
const card: Pick = (d, res) => (d?.title ? d.title + " · " + (d.reviews?.map((r: any) => r.author + ": " + r.rating).join(", ") || "отзывов нет") : plain(d, res));
const review: Pick = (d, res) => (d?.author ? "отзыв #" + d.id + " к фильму " + d.movieId : plain(d, res));
const fav: Pick = (d, res) => (d?.user ? d.user + ": " + d.count + " в избранном" : plain(d, res));
const titles: Pick = (d, res) => (Array.isArray(d) ? d.map((f: any) => f.movie?.title ?? "без фильма").join(", ") || "пусто" : plain(d, res));
const top: Pick = (d, res) => (Array.isArray(d) ? d.map((m: any) => m.title + " (" + m.year + "): " + m.favorites).join(", ") || "пусто" : plain(d, res));
const raw: Pick = (d) => (d?.statusCode ? d.message : JSON.stringify(d));

let base = "";
// запрос без строки в терминале: готовит данные для следующих шагов
async function quiet(path: string, body?: unknown, headers: Record<string, string> = {}) {
  await fetch(base + path, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
}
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
  // шаг 1
  await show("POST", "/movies", { title: "Белый пароход", year: 1976, genre: "drama" }, movie);
  await show("POST", "/movies", { title: "Мульти-пульти", year: 2015, genre: "cartoon" }, movie);
  await show("POST", "/movies", { title: "Джамиля", year: 1969, genre: "drama" }, movie);
  // шаг 2
  await show("GET", "/movies", undefined, page);
  await show("GET", "/movies?page=2", undefined, page);
  await show("GET", "/movies?genre=drama&page=2&limit=1", undefined, page);
  await show("GET", "/movies?genre=comedy", undefined, page);
  // шаг 3
  await show("POST", "/movies/1/reviews", { author: "Айпери", rating: 5, text: "Классика!" }, review);
  await show("POST", "/movies/1/reviews", { author: "Бекзат", rating: 4, text: "Красиво" }, review);
  await show("POST", "/movies/9/reviews", { author: "Кто-то", rating: 3, text: "?" }, review);
  // шаг 4
  await show("GET", "/movies/1", undefined, card);
  await show("GET", "/movies/2", undefined, card);
  await show("GET", "/movies/9", undefined, card);
  // шаг 5: кто отмечает, сказано в заголовке x-user
  await show("POST", "/favorites/1", undefined, fav, as("aiperi"));
  await show("POST", "/favorites/1", undefined, fav, as("aiperi"));
  await show("POST", "/favorites/2", undefined, fav, as("aiperi"));
  await show("POST", "/favorites/2", undefined, fav, as("bekzat"));
  await show("POST", "/favorites/9", undefined, fav, as("bekzat"));
  await show("GET", "/favorites", undefined, titles, as("aiperi"));
  await show("GET", "/favorites", undefined, titles, as("bekzat"));
  // шаг 6
  await show("DELETE", "/movies/1");
  await show("DELETE", "/movies/1");
  await show("GET", "/favorites", undefined, titles, as("aiperi"));
  // шаг 7: ещё два фильма и отметки
  await quiet("/movies", { title: "Курманжан датка", year: 2014, genre: "drama" });
  await quiet("/movies", { title: "Звёздный путь", year: 2009, genre: "scifi" });
  await quiet("/favorites/3", undefined, as("bekzat"));
  await quiet("/favorites/3", undefined, as("azamat"));
  await quiet("/favorites/4", undefined, as("azamat"));
  await show("GET", "/top", undefined, top);

  await app.close();
  const again = await NestFactory.create(AppModule, { logger: false });
  await again.listen(0);
  base = "http://localhost:" + (again.getHttpServer().address() as AddressInfo).port;
  console.log("— сервер перезапущен —");
  await show("GET", "/top", undefined, top);
  // бонус
  for (const rating of [5, 4, 4]) await quiet("/movies/2/reviews", { author: "Зритель", rating, text: "Смешно" });
  await show("GET", "/movies/2/rating", undefined, raw);
  await show("GET", "/movies/3/rating", undefined, raw);
  await show("GET", "/stats", undefined, raw);
  await again.close();
}
main();
