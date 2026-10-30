// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";
import { PrismaService } from "./prisma/prisma.service";
import { seed } from "./seed";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


const page: Pick = (d) => (d?.items ? "стр. " + d.page + "/" + d.pages + " · " + d.items.map((x: any) => x.title + (x._count ? " (" + x._count.reviews + " отз.)" : "")).join(", ") + " (из " + d.total + ")" : plain(d, undefined as any));
const movie: Pick = (d) => (d?.year ? "#" + d.id + " " + d.title + " · " + d.year + (d.description ? " · " + d.description : "") : plain(d, undefined as any));
const titles: Pick = (d) => (Array.isArray(d) ? d.map((m: any) => m.title).join(", ") || "пусто" : plain(d, undefined as any));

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
  await show("GET", "/movies", undefined, page);
  await show("GET", "/movies?genre=drama&sort=-year", undefined, page);
  await show("GET", "/movies/1", undefined, movie);
  await show("POST", "/movies", { title: "Курманжан датка", year: 2014, genre: "drama" }, movie);
  await show("POST", "/movies", { title: "", year: 1800, genre: "horror" });
  await show("PATCH", "/movies/6", { description: "Алайская царица" }, movie);
  await show("PATCH", "/movies/99", { year: 2000 });
  await show("DELETE", "/movies/2");
  await show("GET", "/movies/2");
  await show("GET", "/movies/trash", undefined, titles);
  await show("POST", "/movies/2/restore", undefined, movie);
  await show("POST", "/movies/2/restore");
  await seed(app.get(PrismaService));
  console.log("— сид запущен повторно —");
  await show("GET", "/movies?limit=10", undefined, page);

  await app.close();
}
main();
