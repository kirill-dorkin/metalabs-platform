// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api ПЕРЕСОЗДАЁТ базу (миграции и сид), отправляет запросы шагов 1–3 и печатает ответы.
// Сравните их с «Проверка:» в TASK.ts. Последний аргумент show говорит, кто отправил: aiperi, admin или никто (без токена).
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
  if (d?.count !== undefined) return "в избранном: " + d.count;
  if (Array.isArray(d)) return d.map((m: any) => m.title + " (" + m.year + ")").join(", ") || "пусто";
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
  // ШАГ 1 · удалить фильм (у фильма 5 уже есть отзыв)
  await call("POST", "/movies/5/reviews", { text: "Лучшая повесть о любви", rating: 5 }, aiperi);
  await show("DELETE", "/movies/5");
  await show("DELETE", "/movies/5", undefined, aiperi);
  await show("DELETE", "/movies/42", undefined, admin);
  await show("DELETE", "/movies/5", undefined, admin);
  await show("GET", "/movies/5/reviews");
  // ШАГ 2 · положить в избранное
  await show("POST", "/favorites/3");
  await show("POST", "/favorites/3", undefined, aiperi);
  await show("POST", "/favorites/3", undefined, aiperi);
  await show("POST", "/favorites/42", undefined, aiperi);
  await show("POST", "/favorites/1", undefined, aiperi);
  await show("POST", "/favorites/1", undefined, admin);
  // ШАГ 3 · посмотреть и убрать
  await show("GET", "/favorites", undefined, aiperi);
  await show("DELETE", "/favorites/1", undefined, aiperi);
  await show("DELETE", "/favorites/1", undefined, aiperi);
  await show("GET", "/favorites", undefined, aiperi);
  await show("GET", "/favorites", undefined, admin);
  await show("DELETE", "/movies/3", undefined, admin);
  await show("GET", "/favorites", undefined, aiperi);
  await app.close();
}
main();
