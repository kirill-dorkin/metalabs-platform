// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — собирает проект, поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";
import { setupApp } from "./setup";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.error?.message ? d.error.message
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


const page: Pick = (d) => (d?.items ? "стр. " + d.page + "/" + d.pages + " · " + d.items.map((x: any) => x.title).join(", ") + " (из " + d.total + ")" : plain(d, undefined as any));
const movie: Pick = (d) => (d?.year ? "#" + d.id + " " + d.title + " · " + d.year + " · " + d.genre : plain(d, undefined as any));
const raw: Pick = (d) => JSON.stringify(d);
const docs: Pick = (d) => (d?.openapi ? "OpenAPI: " + d.info.title + " · " + Object.keys(d.paths).join(", ") : plain(d, undefined as any));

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
  setupApp(app);
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;

  const key = { "x-api-key": "team-secret" };
  const as = (user: string) => ({ "x-user": user });
  const titles: Pick = (d) => (Array.isArray(d) ? d.map((m: any) => m.title).join(", ") || "пусто" : plain(d, undefined as any));
  const fav: Pick = (d) => (d?.count ? d.user + ": " + d.count + " в избранном" : plain(d, undefined as any));
  await show("PATCH", "/movies/2", { year: 2016 }, movie, key);
  await show("PATCH", "/movies/2", { year: 1800 }, movie, key);
  await show("DELETE", "/movies/4", undefined, plain, key);
  await show("GET", "/movies/4");
  await show("POST", "/favorites/1", undefined, fav);
  await show("POST", "/favorites/1", undefined, fav, as("aiperi"));
  await show("POST", "/favorites/1", undefined, fav, as("aiperi"));
  await show("POST", "/favorites/3", undefined, fav, as("aiperi"));
  await show("GET", "/favorites", undefined, titles, as("aiperi"));
  await show("DELETE", "/favorites/3", undefined, plain, as("aiperi"));
  await show("GET", "/favorites", undefined, titles, as("bek"));
  await show("POST", "/movies/1/reviews", { author: "Айпери", rating: 5, text: "Классика!" }, (d) => "отзыв #" + d.id, key);
  await show("POST", "/movies/3/reviews", { author: "Бекзат", rating: 3, text: "Не моё" }, (d) => "отзыв #" + d.id, key);
  await show("GET", "/stats", undefined, raw);

  await app.close();
}
main();
