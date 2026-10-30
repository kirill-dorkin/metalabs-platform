// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — пересоздаёт базу (миграции + сид) и проверяет модуль отзывов.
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
  await call("POST", "/auth/register", { email: "bek@mail.kg", name: "Бекзат", password: "qwerty789" });
  const aiperi = await token("aiperi@mail.kg", "secret123");
  const bek = await token("bek@mail.kg", "qwerty789");
  const admin = await token("admin@kino.kg", "admin12345");

  await show("GET", "/movies/1/reviews");
  await show("POST", "/movies/1/reviews", { text: "Шедевр Айтматова", rating: 5 });
  await show("POST", "/movies/1/reviews", { text: "Шедевр Айтматова", rating: 9 }, aiperi);
  await show("POST", "/movies/42/reviews", { text: "Нет такого", rating: 3 }, aiperi);
  await show("POST", "/movies/1/reviews", { text: "Шедевр Айтматова", rating: 5 }, aiperi);
  await show("POST", "/movies/1/reviews", { text: "Ещё раз", rating: 4 }, aiperi);
  await show("POST", "/movies/1/reviews", { text: "Грустно, но сильно", rating: 4 }, bek);
  await show("GET", "/movies/1/reviews");
  await show("DELETE", "/reviews/1", undefined, bek);
  await show("DELETE", "/reviews/2", undefined, admin);
  await show("GET", "/movies/1/reviews");
  await app.close();
}
main();
