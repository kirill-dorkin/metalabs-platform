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


const user: Pick = (d) => (d?.email ? "#" + d.id + " " + d.name + (d.passwordHash !== undefined || d.failedLogins !== undefined ? " · ⚠ ЛИШНЕЕ В ОТВЕТЕ" : " · без пароля ✓") : plain(d, undefined as any));
const login: Pick = (d) => (d?.email ? "вход: " + d.name : plain(d, undefined as any));
const raw: Pick = (d) => JSON.stringify(d);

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
  const bad = { email: "aiperi@mail.kg", password: "wrong-pass1" };
  const good = { email: "aiperi@mail.kg", password: "kino2026" };
  await show("POST", "/auth/register", { email: "aiperi@mail.kg", name: "Айпери", password: "12345678" }, user);
  await show("POST", "/auth/register", { email: "Aiperi@mail.kg", name: "Айпери", password: "kino2026" }, user);
  await show("POST", "/auth/register", { email: "aiperi@mail.kg", name: "Двойник", password: "kino2026" }, user);
  await show("POST", "/auth/login", good, login);
  const codes: number[] = [];
  for (let i = 0; i < 5; i++) codes.push((await fetch(base + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(bad) })).status);
  console.log("5 неверных паролей подряд → " + codes.join(", "));
  await show("POST", "/auth/login", good, login);
  // «прошло 15 минут»: сдвигаем блокировку в прошлое
  await app.get(PrismaService).user.update({ where: { email: "aiperi@mail.kg" }, data: { lockedUntil: new Date(Date.now() - 1000) } });
  console.log("— прошло 15 минут —");
  await show("POST", "/auth/login", good, login);
  await show("POST", "/auth/login", bad, login);
  await show("GET", "/users/1/public", undefined, raw);
  await show("PATCH", "/users/1", { name: "Айпери К." }, user);
  await show("PATCH", "/users/1", { email: "hack@mail.kg" }, user);
  await show("PATCH", "/users/1/password", { oldPassword: "kino2026", newPassword: "password" });
  await show("PATCH", "/users/1/password", { oldPassword: "kino2026", newPassword: "kino2027" });
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "kino2027" }, login);

  await app.close();
}
main();
