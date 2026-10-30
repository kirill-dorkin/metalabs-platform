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
const users: Pick = (d) => (Array.isArray(d) ? d.length + " шт. · " + d.map((u: any) => u.role).join(", ") : d?.email ? who(d) : plain(d, undefined as any));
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
  // ШАГ 1
  await show("POST", "/auth/register", { email: "aiperi@mail.kg", name: "Айпери", password: "secret123" }, users);
  await show("POST", "/auth/register", { email: "bek@mail.kg", name: "Бекзат", password: "qwerty789" }, users);
  const admin = await login("admin@metalabs.kg", "admin12345");
  const aiperi = await login("aiperi@mail.kg", "secret123");
  await show("GET", "/auth/me", undefined, me, admin);
  await show("GET", "/auth/me", undefined, me, aiperi);
  // ШАГ 2
  await show("GET", "/admin/users", undefined, users);
  await show("GET", "/admin/users", undefined, users, aiperi);
  await show("GET", "/admin/users", undefined, users, admin);
  // ШАГ 3
  await show("POST", "/notes", { text: "Купить хлеб" }, notes, aiperi);
  const bek = await login("bek@mail.kg", "qwerty789");
  await show("DELETE", "/notes/1", undefined, notes, bek);
  await show("DELETE", "/notes/1", undefined, notes, admin);
  await show("PATCH", "/admin/users/3/role", { role: "boss" }, users, admin);
  await show("PATCH", "/admin/users/3/role", { role: "admin" }, users, admin);
  await show("GET", "/admin/users", undefined, users, bek);
  const bek2 = await login("bek@mail.kg", "qwerty789");
  await show("GET", "/admin/users", undefined, users, bek2);

  await app.close();
}
main();
