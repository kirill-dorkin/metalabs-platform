// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";
import { PrismaService } from "./prisma/prisma.service";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


// пользователь; если в ответе есть хэш — это ошибка
const user: Pick = (d) => (d?.email ? "#" + d.id + " " + d.name + " · " + d.email + (d.passwordHash !== undefined || d.password !== undefined ? " · ⚠ ПАРОЛЬ В ОТВЕТЕ" : " · без пароля ✓") : plain(d, undefined as any));
const login: Pick = (d) => (d?.email ? "вход: " + d.name : plain(d, undefined as any));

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
  await show("POST", "/auth/register", { email: " Aiperi@Mail.kg ", name: "Айпери", password: "secret123" }, user);
  await show("POST", "/auth/register", { email: "aiperi@mail.kg", name: "Двойник", password: "another123" }, user);
  await show("POST", "/auth/register", { email: "not-email", name: "Б", password: "123" }, user);
  // что лежит в базе
  const prisma = app.get(PrismaService);
  const row = await prisma.user.findUniqueOrThrow({ where: { email: "aiperi@mail.kg" } });
  console.log("в базе: " + row.passwordHash.slice(0, 7) + "… (" + row.passwordHash.length + " символов), пароля нет ✓");
  await show("POST", "/auth/register", { email: "bek@mail.kg", name: "Бекзат", password: "secret123" }, user);
  const rows = await prisma.user.findMany({ orderBy: { id: "asc" } });
  console.log("одинаковые пароли → хэши " + (rows[0].passwordHash !== rows[1].passwordHash ? "разные ✓" : "одинаковые ⚠"));
  await show("POST", "/auth/login", { email: "AIPERI@mail.kg", password: "secret123" }, login);
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "wrong-pass" }, login);
  await show("POST", "/auth/login", { email: "nobody@mail.kg", password: "secret123" }, login);
  await show("GET", "/users/1", undefined, user);
  await show("PATCH", "/users/1/password", { oldPassword: "wrong-pass", newPassword: "newsecret456" });
  await show("PATCH", "/users/1/password", { oldPassword: "secret123", newPassword: "newsecret456" });
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "secret123" }, login);
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "newsecret456" }, login);

  await app.close();
}
main();
