// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — пересоздаёт базу (миграции + сид) и проверяет MVP: избранное, сводку, удаление фильма.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

try { process.loadEnvFile?.(".env"); } catch { /* нет файла */ }

let base = "";
async function call(method: string, path: string, body?: unknown, token?: string) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  const res = await fetch(base + "/api" + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { res, data: await res.json().catch(() => null) };
}
const msg = (d: any) => [d?.message].flat().join("; ");
// ответ → короткая строка
function sum(d: any): string {
  if (d?.items) return d.movie.title + " · " + d.items.length + " шт. · средняя " + (d.avg ?? "—");
  if (d?.rating) return "★" + d.rating + " " + d.text;
  if (d?.count !== undefined) return "в избранном: " + d.count;
  if (d?.users !== undefined) return "фильмов " + d.movies + " · отзывов " + d.reviews + " · пользователей " + d.users + " · лучший: " + (d.top ? d.top.title + " (" + d.top.avg + ")" : "—");
  if (Array.isArray(d)) return d.map((m: any) => m.title).join(", ") || "пусто";
  if (d?.title) return "#" + d.id + " " + d.title;
  return msg(d);
}
async function show(method: string, path: string, body?: unknown, token?: string) {
  const { res, data } = await call(method, path, body, token);
  console.log(method + " /api" + path + " → " + res.status + (res.status === 204 ? "" : " · " + sum(data)));
}

async function main() {
  const { AppModule } = await import("./app.module");
  const { setupApp } = await import("./setup");
  const app = await NestFactory.create(AppModule, { logger: false });
  setupApp(app);
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const token = async (email: string, password: string) => (await call("POST", "/auth/login", { email, password })).data?.accessToken as string;
  const aiperi = await token("aiperi@mail.kg", "secret123");
  const admin = await token("admin@kino.kg", "admin12345");
  // ШАГ 1 · избранное
  await show("POST", "/favorites/1");
  await show("POST", "/favorites/1", undefined, aiperi);
  await show("POST", "/favorites/1", undefined, aiperi);
  await show("POST", "/favorites/42", undefined, aiperi);
  await show("POST", "/favorites/3", undefined, aiperi);
  await show("GET", "/favorites", undefined, aiperi);
  await show("DELETE", "/favorites/3", undefined, aiperi);
  // ШАГ 2 · сводка
  await call("POST", "/movies/5/reviews", { text: "Лучшая повесть о любви", rating: 5 }, aiperi);
  await show("GET", "/stats", undefined, aiperi);
  await show("GET", "/stats", undefined, admin);
  // ШАГ 3 · удалить фильм
  await show("DELETE", "/movies/5", undefined, aiperi);
  await show("DELETE", "/movies/5", undefined, admin);
  await show("GET", "/movies/5");
  await show("GET", "/stats", undefined, admin);
  await app.close();
}
main();
