// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — пересоздаёт базу (миграции + сид), поднимает API и проверяет безопасность каркаса.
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
const say = (method: string, path: string, res: Response, text: string) => console.log(method + " /api" + path + " → " + res.status + " · " + text);
const msg = (d: any) => [d?.message].flat().join("; ");

async function main() {
  const { AppModule } = await import("./app.module");
  const { setupApp } = await import("./setup");
  const app = await NestFactory.create(AppModule, { logger: false });
  setupApp(app);
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const token = async (email: string, password: string) => (await call("POST", "/auth/login", { email, password })).data?.accessToken as string;

  const h = await call("GET", "/health");
  say("GET", "/health", h.res, (h.data?.status ?? msg(h.data)) + " · защитные заголовки: " + (h.res.headers.get("x-content-type-options") === "nosniff" ? "есть ✓" : "нет"));
  const list = await call("GET", "/movies");
  say("GET", "/movies", list.res, Array.isArray(list.data) ? list.data.length + " шт." : msg(list.data));
  const movie = { title: "Курманжан датка", year: 2014, genre: "drama" };
  const r1 = await call("POST", "/movies", movie);
  say("POST", "/movies", r1.res, msg(r1.data));
  const r2 = await call("POST", "/movies", movie, await token("aiperi@mail.kg", "secret123"));
  say("POST", "/movies", r2.res, msg(r2.data));
  const admin = await token("admin@kino.kg", "admin12345");
  const r3 = await call("POST", "/movies", { ...movie, isAdmin: true }, admin);
  say("POST", "/movies", r3.res, msg(r3.data));
  const r4 = await call("POST", "/movies", { ...movie, year: 1800 }, admin);
  say("POST", "/movies", r4.res, msg(r4.data));
  const r5 = await call("POST", "/movies", movie, admin);
  say("POST", "/movies", r5.res, r5.data?.title ? "#" + r5.data.id + " " + r5.data.title + " · " + r5.data.year : msg(r5.data));
  await app.close();
}
main();
