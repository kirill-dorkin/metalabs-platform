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
  await show("GET", "/health", undefined, raw);
  await show("GET", "/movies", undefined, page);
  await show("GET", "/movies?genre=drama", undefined, page);
  await show("GET", "/movies?q=пароход", undefined, page);
  await show("GET", "/movies?genre=horror");
  await show("GET", "/movies/5", undefined, movie);
  await show("GET", "/movies/42", undefined, raw);
  await show("POST", "/movies", { title: "Курманжан датка", year: 2014, genre: "drama" }, movie);
  await show("POST", "/movies", { title: "Курманжан датка", year: 2014, genre: "drama" }, movie, key);
  await show("POST", "/movies", { title: "", year: 1800, genre: "drama" }, movie, key);
  await show("GET", "/docs-json", undefined, docs);

  await app.close();
}
main();
