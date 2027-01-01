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
// какие заголовки /docs отправит с запросом: из Authorize или из полей самого маршрута
const sends = (...routes: string[]): Pick => (d) => routes.map((route) => {
  const [method, path] = route.split(" ");
  const same = (p: string) => p.replace(/\{[^}]*\}/g, "{id}") === path;
  const op = d?.paths?.[Object.keys(d.paths).find(same) ?? ""]?.[method.toLowerCase()];
  const keys = (op?.security ?? []).flatMap((s: any) => Object.keys(s)).map((k: string) => d.components?.securitySchemes?.[k]?.name);
  const fields = (op?.parameters ?? []).filter((p: any) => p.in === "header" && !keys.includes(p.name)).map((p: any) => p.name + " (поле)");
  return route + ": " + ([...new Set([...keys, ...fields])].filter(Boolean).join(", ") || "ничего");
}).join(" · ");

let base = "";
async function show(method: string, path: string, body?: unknown, pick: Pick = plain, headers: Record<string, string> = {}, who = "") {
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
  console.log(method + " " + path + (who && " " + who) + " → " + res.status + (summary ? " · " + summary : ""));
}

async function main() {
  const app = await NestFactory.create(AppModule, { logger: false });
  setupApp(app);
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;

  const titles: Pick = (d) => (Array.isArray(d) ? d.map((m: any) => m.title).join(", ") || "пусто" : plain(d, undefined as any));
  const fav: Pick = (d) => (d?.user ? d.user + ": " + d.count + " в избранном" : plain(d, undefined as any));
  const rated: Pick = (d) => (d?.rating ? "оценка " + d.rating : plain(d, undefined as any));
  const club = (method: string, path: string, body?: unknown, pick: Pick = plain) => show(method, path, body, pick, { "x-api-key": "team-secret" }, "с ключом");
  const as = (user: string, method: string, path: string, pick: Pick = plain) => show(method, path, undefined, pick, { "x-user": user }, "от " + user);

  // шаг 1
  await show("PATCH", "/movies/2", { year: 2016 }, movie, {}, "без ключа");
  await club("PATCH", "/movies/2", { year: 2016 }, movie);
  await club("PATCH", "/movies/2", { year: 1800 }, movie);
  await club("PATCH", "/movies/42", { year: 2016 }, movie);
  // шаг 2
  await club("DELETE", "/movies/4");
  await club("DELETE", "/movies/4");
  await show("GET", "/movies?limit=10", undefined, page);
  // шаг 3
  await show("GET", "/favorites", undefined, titles, {}, "без имени");
  await as("aiperi", "GET", "/favorites", titles);
  // шаг 4
  await show("POST", "/favorites/1", undefined, fav, {}, "без имени");
  await as("aiperi", "POST", "/favorites/1", fav);
  await as("aiperi", "POST", "/favorites/1", fav);
  await as("aiperi", "POST", "/favorites/3", fav);
  await as("aiperi", "POST", "/favorites/42", fav);
  await as("bek", "POST", "/favorites/3", fav);
  await as("aiperi", "GET", "/favorites", titles);
  await show("POST", "/movies", { title: "Курманжан датка", year: 2014, genre: "drama" }, movie, {}, "без ключа");
  // шаг 5
  await as("aiperi", "DELETE", "/favorites/3");
  await as("aiperi", "DELETE", "/favorites/3");
  await as("aiperi", "GET", "/favorites", titles);
  await as("bek", "GET", "/favorites", titles);
  // шаг 6
  await club("DELETE", "/movies/3");
  await as("bek", "GET", "/favorites", titles);
  await as("bek", "POST", "/favorites/2", fav);
  // шаг 7
  await show("GET", "/docs-json", undefined, sends("PATCH /movies/{id}", "DELETE /movies/{id}"));
  await show("GET", "/docs-json", undefined, sends("GET /favorites", "POST /favorites/{id}", "DELETE /favorites/{id}"));
  // бонус
  await show("GET", "/stats", undefined, raw);
  await club("POST", "/movies/1/reviews", { author: "Айпери", rating: 5, text: "Классика!" }, rated);
  await club("POST", "/movies/1/reviews", { author: "Бекзат", rating: 3, text: "Грустно" }, rated);
  await club("POST", "/movies/5/reviews", { author: "Нурлан", rating: 5, text: "Очень красиво" }, rated);
  await show("GET", "/stats", undefined, raw);
  await club("DELETE", "/movies/5");
  await show("GET", "/stats", undefined, raw);

  await app.close();
}
main();
