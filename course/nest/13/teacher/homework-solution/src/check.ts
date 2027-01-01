// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api ПЕРЕСОЗДАЁТ базу (миграции и сид), поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { PrismaService } from "./prisma/prisma.service";

// как в main.ts: секреты из .env до загрузки модулей
try { process.loadEnvFile?.(".env"); } catch { /* нет файла */ }

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


// токен: три части через точку; вторая это данные в base64url (не шифр!)
const parts = (t: string) => t.split(".");
const payload = (t: string) => JSON.parse(Buffer.from(parts(t)[1], "base64url").toString());
let token = "";
const tok: Pick = (d) => (d?.accessToken ? ((token = d.accessToken), "в токене роль: " + payload(d.accessToken).role) : plain(d, undefined as any));
// лишнее в ответе: дата там, где её не просили, и хэш пароля где угодно
const extra = (u: any, date: boolean) => (date && u.createdAt ? " · лишняя дата" : "") + (u.passwordHash ? " · виден passwordHash" : "");
const who = (u: any) => u.name + " · " + u.role;
const fresh: Pick = (d) => (d?.email ? who(d) + extra(d, true) : plain(d, undefined as any));
const stats: Pick = (d) => (d?.users !== undefined ? "пользователей " + d.users + " · админов " + d.admins + " · заблокировано " + d.banned + " · заметок " + d.notes : plain(d, undefined as any));
const users: Pick = (d) => (Array.isArray(d) ? d.length + " шт. · " + d.map((u: any) => u.role + (u.banned ? " ⛔" : "")).join(", ") + (d.every((u: any) => u.createdAt) ? " · даты есть" : " · нет даты") + extra(d[0] ?? {}, false) : d?.email ? who(d) + extra(d, false) : plain(d, undefined as any));
const notes: Pick = (d) => (Array.isArray(d) ? d.length + " шт." : d?.text ? "заметка #" + d.id + ": " + d.text : plain(d, undefined as any));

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
  const { AppModule } = await import("./app.module");
  const app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const bearer = (t: string) => ({ Authorization: "Bearer " + t });
  const login = async (email: string, password: string) => { await show("POST", "/auth/login", { email, password }, tok); return bearer(token); };
  // ШАГ 1: даты видит только админ
  await show("POST", "/auth/register", { email: "aiperi@mail.kg", name: "Айпери", password: "secret123" }, fresh);
  await show("POST", "/auth/register", { email: "bek@mail.kg", name: "Бекзат", password: "qwerty789" }, fresh);
  const admin = await login("admin@metalabs.kg", "admin12345");
  const aiperi = await login("aiperi@mail.kg", "secret123");
  const bek = await login("bek@mail.kg", "qwerty789");
  await show("GET", "/admin/users", undefined, users, admin);
  // ШАГ 2: Бекзата повысили и понизили, а токен у него прежний
  await show("PATCH", "/admin/users/3/role", { role: "admin" }, users, admin);
  await show("GET", "/admin/users", undefined, users, bek);
  await show("PATCH", "/admin/users/3/role", { role: "user" }, users, admin);
  await show("GET", "/admin/users", undefined, users, bek);
  // ШАГ 3: роль себе не меняет ни первый админ, ни второй
  await show("PATCH", "/admin/users/1/role", { role: "user" }, users, admin);
  await show("PATCH", "/admin/users/99/role", { role: "admin" }, users, admin);
  await show("PATCH", "/admin/users/3/role", { role: "admin" }, users, admin);
  await show("PATCH", "/admin/users/3/role", { role: "user" }, users, bek);
  await show("PATCH", "/admin/users/3/role", { role: "user" }, users, admin);
  // ШАГ 4: заблокировали Айпери (id 2), у Бекзата всё как было
  await show("POST", "/admin/users/2/ban", undefined, plain, admin);
  await show("GET", "/notes", undefined, notes, aiperi);
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "secret123" }, tok);
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "не тот пароль" }, tok);
  await show("GET", "/notes", undefined, notes, bek);
  await show("POST", "/admin/users/1/ban", undefined, plain, admin);
  await show("POST", "/admin/users/99/ban", undefined, plain, admin);
  await show("GET", "/admin/users", undefined, users, admin);
  await show("POST", "/admin/users/2/unban", undefined, plain, admin);
  await show("GET", "/notes", undefined, notes, aiperi);
  // ШАГ 5: удалили Айпери, заметка Бекзата осталась
  const db = app.get(PrismaService);
  await show("POST", "/notes", { text: "Купить хлеб" }, notes, aiperi);
  await show("POST", "/notes", { text: "Позвонить маме" }, notes, bek);
  await show("DELETE", "/admin/users/1", undefined, plain, admin);
  await show("DELETE", "/admin/users/99", undefined, plain, admin);
  await show("DELETE", "/admin/users/2", undefined, plain, admin);
  await show("GET", "/notes", undefined, notes, aiperi);
  await show("GET", "/notes", undefined, notes, bek);
  console.log("в базе осталось заметок: " + (await db.note.count()));
  // ШАГ 6: числа все разные, чтобы не перепутать
  await show("GET", "/admin/stats", undefined, stats, bek);
  await db.user.create({ data: { email: "nurai@mail.kg", name: "Нурай", passwordHash: "-", role: "admin" } });
  await db.user.create({ data: { email: "timur@mail.kg", name: "Тимур", passwordHash: "-" } });
  await db.note.createMany({ data: ["Хлеб", "Молоко", "Чай", "Сыр"].map((text) => ({ text, userId: 3 })) });
  await fetch(base + "/admin/users/3/ban", { method: "POST", headers: admin });
  console.log("— пришли Нурай (админ) и Тимур, Бекзат заблокирован, заметок пять —");
  await show("GET", "/admin/stats", undefined, stats, admin);
  await show("DELETE", "/admin/users/3", undefined, plain, admin);
  await show("GET", "/admin/stats", undefined, stats, admin);

  await app.close();
}
main();
