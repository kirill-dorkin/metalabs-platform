// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";

// как в main.ts: секреты из .env до загрузки модулей
try { process.loadEnvFile?.(".env"); } catch { /* нет файла */ }

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
// вход выдаёт access (JWT) и refresh (случайная строка)
const pair: Pick = (d, res) => {
  if (!d?.accessToken) return plain(d, res);
  const p = JSON.parse(Buffer.from(d.accessToken.split(".")[1], "base64url").toString());
  return "access " + (p.exp - p.iat) / 60 + " мин" + (d.refreshToken ? " + refresh" : ", refresh нет") + (p.sub && p.email ? "" : " · ⚠ в accessToken нет sub или email");
};
const noHash = (text: string) => (/hash/i.test(text) ? " · ⚠ в ответе есть хэш" : " · без хэша ✓");
const me: Pick = (d, res) => (d?.email ? d.name + " · " + d.email + noHash(JSON.stringify(d)) : plain(d, res));
const visits: Pick = (d, res) => (Array.isArray(d) ? "входов " + d.length + noHash(JSON.stringify(d)) : plain(d, res));

let base = "";
async function show(method: string, path: string, body?: unknown, pick: Pick = plain, headers: Record<string, string> = {}, name = path) {
  const init: RequestInit = { method, headers: { ...headers } };
  if (body !== undefined) {
    init.headers = { ...headers, "Content-Type": "application/json" };
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  const res = await fetch(base + path, init);
  const type = res.headers.get("content-type") ?? "";
  const text = await res.text();
  let summary = text, data: any = null;
  if (type.includes("application/json")) {
    try { data = JSON.parse(text); summary = pick(data, res); } catch { summary = "не JSON: " + text; }
  }
  console.log(method + " " + name + " → " + res.status + (summary ? " · " + summary : ""));
  return data;
}

async function main() {
  const { AppModule } = await import("./app.module");
  const app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const bearer = (d: any) => ({ Authorization: "Bearer " + d?.accessToken });
  const login = (email: string, password: string) => show("POST", "/auth/login", { email, password }, pair);
  // вход без строки в терминале: нужен для следующей проверки
  const quiet = async (email: string, password: string): Promise<any> =>
    (await fetch(base + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) })).json();
  const refresh = (d: any) => show("POST", "/auth/refresh", { refreshToken: d?.refreshToken }, pair);
  const logout = (d: any) => show("POST", "/auth/logout", { refreshToken: d?.refreshToken });
  const A = "aiperi@mail.kg", B = "bekzat@mail.kg", OLD = "secret123", NEW = "newsecret456";
  // модель RefreshToken появится в шаге 3, до этого TypeScript её не знает: поэтому any
  const db: any = new PrismaClient();
  const sessions = async (tokens: string[]) => {
    if (!db.refreshToken) return console.log("в базе: модели RefreshToken ещё нет");
    const rows: any[] = await db.refreshToken.findMany();
    const hashes = tokens.every((t) => t && rows.some((r) => r.tokenHash === sha256(t))) && !rows.some((r) => tokens.includes(r.tokenHash));
    const week = rows.every((r) => Math.abs(r.expiresAt.getTime() - Date.now() - 7 * 86_400_000) < 600_000);
    console.log("в базе: входов " + rows.length + (hashes ? " · только хэши ✓" : " · ⚠ хэш sha256 не найден") + (week ? " · каждый на 7 дней" : " · ⚠ срок не 7 дней"));
  };

  // шаг 1
  await show("POST", "/auth/register", { email: A, name: "Айпери", password: OLD });
  await show("POST", "/auth/register", { email: B, name: "Бекзат", password: OLD });
  let aiperi = await quiet(A, OLD), bekzat = await quiet(B, OLD);
  await show("GET", "/auth/me", undefined, me, bearer(aiperi));
  await show("GET", "/me", undefined, me);
  await show("GET", "/me", undefined, me, bearer(aiperi));
  await show("GET", "/me", undefined, me, bearer(bekzat));
  // шаг 2: одна буква, 41 буква, чужое поле, две буквы
  await show("PATCH", "/me", { name: "А" }, me, bearer(aiperi));
  await show("PATCH", "/me", { name: "А".repeat(41) }, me, bearer(aiperi));
  await show("PATCH", "/me", { name: "Айпери", email: "new@mail.kg" }, me, bearer(aiperi));
  await show("PATCH", "/me", { name: "Ая" }, me, bearer(aiperi));
  await show("PATCH", "/me", { name: "Айпери К." }, me, bearer(aiperi));
  await show("GET", "/me", undefined, me, bearer(bekzat));
  // шаг 3: прошлые входы убираем, чтобы счёт начался с нуля
  await db.refreshToken?.deleteMany();
  aiperi = await login(A, OLD);
  bekzat = await login(B, OLD);
  await sessions([aiperi?.refreshToken, bekzat?.refreshToken]);
  // шаг 4: aiperi обновляет вход, потом пробует старый токен
  const used = aiperi;
  aiperi = await refresh(used);
  await refresh(used);
  await show("GET", "/me", undefined, me, bearer(aiperi));
  const late = await quiet(A, OLD);
  await db.refreshToken?.updateMany({ where: { tokenHash: sha256(String(late.refreshToken)) }, data: { expiresAt: new Date(Date.now() - 1000) } });
  console.log("(у одного входа прошло 7 дней)");
  await refresh(late);
  await refresh(late);
  await sessions([aiperi?.refreshToken, bekzat?.refreshToken]);
  // шаг 5: aiperi это ноутбук, phone телефон
  let phone = await quiet(A, OLD);
  console.log("(Айпери вошла ещё и с телефона, потом вышла на нём)");
  await logout(phone);
  await refresh(phone);
  aiperi = await refresh(aiperi);
  await logout(phone);
  // шаг 6
  phone = await quiet(A, OLD);
  console.log("(Айпери снова вошла с телефона)");
  await show("POST", "/me/password", { oldPassword: "wrong-pass", newPassword: NEW }, plain, bearer(aiperi));
  await show("POST", "/me/password", { oldPassword: OLD, newPassword: NEW }, plain, bearer(aiperi));
  console.log("(ноутбук, телефон и Бекзат обновляют вход)");
  await refresh(aiperi);
  await refresh(phone);
  bekzat = await refresh(bekzat);
  await login(A, OLD);
  aiperi = await login(A, NEW);
  // бонус: сначала вход Айпери пробует закрыть Бекзат
  const list = await show("GET", "/me/sessions", undefined, visits, bearer(aiperi));
  const close = (d: any) => show("DELETE", "/me/sessions/" + (list?.[0]?.id ?? 0), undefined, plain, bearer(d), "/me/sessions/:id");
  await close(bekzat);
  await close(aiperi);
  await refresh(aiperi);
  await db.$disconnect();

  await app.close();
}
main();
