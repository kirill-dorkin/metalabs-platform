// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

// как в main.ts: секреты из .env до загрузки модулей
try { process.loadEnvFile?.(".env"); } catch { /* нет файла */ }

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


// токен: три части через точку; вторая — данные в base64url (не шифр!)
const parts = (t: string) => t.split(".");
const payload = (t: string) => JSON.parse(Buffer.from(parts(t)[1], "base64url").toString());
let token = "";
const tok: Pick = (d) => (d?.accessToken ? ((token = d.accessToken), "в токене роль: " + payload(d.accessToken).role) : plain(d, undefined as any));
const who = (u: any) => u.name + " · " + u.role;
const me: Pick = (d) => (d?.email ? "это " + who(d) : plain(d, undefined as any));
const stats: Pick = (d) => (d?.users !== undefined ? "пользователей " + d.users + " · админов " + d.admins + " · заблокировано " + d.banned + " · заметок " + d.notes : plain(d, undefined as any));
const users: Pick = (d) => (Array.isArray(d) ? d.length + " шт. · " + d.map((u: any) => u.role + (u.banned ? " ⛔" : "")).join(", ") : d?.email ? who(d) : plain(d, undefined as any));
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
  await show("POST", "/auth/register", { email: "aiperi@mail.kg", name: "Айпери", password: "secret123" }, users);
  await show("POST", "/auth/register", { email: "bek@mail.kg", name: "Бекзат", password: "qwerty789" }, users);
  const admin = await login("admin@metalabs.kg", "admin12345");
  const aiperi = await login("aiperi@mail.kg", "secret123");
  const bek = await login("bek@mail.kg", "qwerty789");
  // ШАГ 1: роль — из базы, а не из токена
  await show("PATCH", "/admin/users/3/role", { role: "admin" }, users, admin);
  await show("GET", "/admin/users", undefined, users, bek);
  await show("PATCH", "/admin/users/3/role", { role: "user" }, users, admin);
  await show("GET", "/admin/users", undefined, users, bek);
  // ШАГ 2: себя не трогаем
  await show("PATCH", "/admin/users/1/role", { role: "user" }, users, admin);
  await show("PATCH", "/admin/users/99/role", { role: "admin" }, users, admin);
  // ШАГ 3: блокировка
  await show("POST", "/admin/users/2/ban", undefined, plain, admin);
  await show("GET", "/notes", undefined, notes, aiperi);
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "secret123" }, tok);
  await show("POST", "/admin/users/1/ban", undefined, plain, admin);
  await show("GET", "/admin/users", undefined, users, admin);
  await show("POST", "/admin/users/2/unban", undefined, plain, admin);
  await show("GET", "/notes", undefined, notes, aiperi);
  // ШАГ 4: удаление и статистика
  await show("POST", "/notes", { text: "Купить хлеб" }, notes, aiperi);
  await show("GET", "/admin/stats", undefined, stats, admin);
  await show("GET", "/admin/stats", undefined, stats, aiperi);
  await show("DELETE", "/admin/users/1", undefined, plain, admin);
  await show("DELETE", "/admin/users/2", undefined, plain, admin);
  await show("GET", "/notes", undefined, notes, aiperi);
  await show("GET", "/admin/stats", undefined, stats, admin);

  await app.close();
}
main();
