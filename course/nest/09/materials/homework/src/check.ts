// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api ПЕРЕСОЗДАЁТ базу (миграции и сид), поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";
import { PrismaService } from "./prisma/prisma.service";
import { seed } from "./seed";

type Pick = (data: any, res?: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);

// список: страница, фильмы с числом отзывов и поля, о которых не просили
const page: Pick = (d, res) => {
  if (!d?.items) return plain(d, res);
  const films = d.items.map((x: any) => x.title + (x._count ? " (" + x._count.reviews + " отз.)" : "")).join(", ") || "пусто";
  const extra = Object.keys(d.items[0] ?? {}).filter((k) => !["id", "title", "year", "_count"].includes(k));
  return "стр. " + d.page + "/" + d.pages + " · " + films + " (из " + d.total + ")" + (extra.length ? " · лишние поля: " + extra.join(", ") : "");
};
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

// имя миграции под этим номером, какой её запомнила база
async function migration(prisma: PrismaService, n: number) {
  const rows = await prisma.$queryRaw<{ migration_name: string }[]>`SELECT migration_name FROM _prisma_migrations ORDER BY migration_name`.catch(() => []);
  console.log("Миграция " + n + ": " + (rows[n - 1]?.migration_name.replace(/^\d+_/, "") ?? "ещё нет"));
}
async function amount(prisma: PrismaService, label: string) {
  try {
    console.log(label + ": фильмов " + (await prisma.movie.count()) + ", отзывов " + (await prisma.review.count()));
  } catch { console.log(label + ": таблиц нет"); }
}
async function again(prisma: PrismaService) {
  try { await seed(prisma); return true; } catch (e: any) { console.log("Сид ещё раз: ошибка " + (e.code ?? e.message)); return false; }
}
async function added(prisma: PrismaService) {
  const film: any = await prisma.movie.findUnique({ where: { id: 1 } }).catch(() => null);
  console.log("Дата добавления фильма 1: " + (film?.createdAt ? "есть" : "пусто"));
}
const pause = () => new Promise((done) => setTimeout(done, 20));

async function main() {
  const app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const prisma = app.get(PrismaService);

  // шаг 1
  await migration(prisma, 1);
  // шаг 2
  await amount(prisma, "В базе");
  if (await again(prisma)) await amount(prisma, "Сид ещё раз");
  // шаг 3
  await migration(prisma, 2);
  await show("GET", "/movies/1", undefined, movie);
  await added(prisma);
  // шаг 4
  await show("GET", "/movies", undefined, page);
  await show("GET", "/movies?page=2", undefined, page);
  await show("GET", "/movies?sort=year", undefined, page);
  await show("GET", "/movies?genre=drama&sort=-year", undefined, page);
  // шаг 5
  await show("POST", "/movies", { title: "Курманжан датка", year: 2014, genre: "drama" }, movie);
  await show("POST", "/movies", { title: "", year: 1899, genre: "horror" });
  await show("PATCH", "/movies/6", { description: "Алайская царица" }, movie);
  await show("PATCH", "/movies/6", { year: 2031 }, movie);
  await show("PATCH", "/movies/99", { year: 2000 }, movie);
  // шаг 6
  await show("DELETE", "/movies/2");
  await show("DELETE", "/movies/2");
  await pause(); // чтобы время удаления у двух фильмов было разным
  await show("DELETE", "/movies/3");
  await show("GET", "/movies/2", undefined, movie);
  await show("PATCH", "/movies/2", { year: 2000 }, movie);
  await show("GET", "/movies", undefined, page);
  await show("GET", "/movies?genre=scifi", undefined, page); // фантастика вся в корзине
  await show("GET", "/movies/trash", undefined, titles);
  await show("POST", "/movies/3/restore", undefined, movie);
  await show("POST", "/movies/3/restore", undefined, movie);
  // шаг 7
  await show("DELETE", "/movies/trash");
  await show("GET", "/movies/trash", undefined, titles);
  await show("DELETE", "/movies/trash");
  await show("DELETE", "/movies/4");
  console.log("(сид запущен ещё раз)");
  await again(prisma);
  await show("GET", "/movies", undefined, page);

  await app.close();
}
main();
