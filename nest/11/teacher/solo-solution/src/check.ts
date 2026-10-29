// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


const member: Pick = (d) => (d?.role ? "#" + d.id + " " + d.name + " · " + d.role + (d.passwordHash !== undefined ? " · ⚠ ХЭШ В ОТВЕТЕ" : "") : plain(d, undefined as any));
const login: Pick = (d) => (d?.role ? "вход: " + d.name + " (" + d.role + ")" : plain(d, undefined as any));
const list: Pick = (d) => (Array.isArray(d) ? d.length + " шт. · " + (d.every((m: any) => m.passwordHash === undefined) ? "без хэшей ✓" : "⚠ хэши в ответе") : plain(d, undefined as any));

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
  const reg = (email: string, name: string, password: string, inviteCode: string) => ({ email, name, password, inviteCode });
  await show("POST", "/auth/register", reg("aiperi@mail.kg", "Айпери", "secret123", "HELLO"), member);
  await show("POST", "/auth/register", reg("aiperi@mail.kg", "Айпери", "secret123", "METALABS-2026"), member);
  await show("POST", "/auth/register", reg("bek@mail.kg", "Бекзат", "qwerty789", "METALABS-2026"), member);
  await show("POST", "/auth/register", reg("BEK@mail.kg", "Бекзат 2", "qwerty789", "METALABS-2026"), member);
  await show("GET", "/members", undefined, list);
  await show("POST", "/auth/login", { email: "bek@mail.kg", password: "qwerty789" }, login);
  await show("POST", "/auth/login", { email: "bek@mail.kg", password: "qwerty000" }, login);
  await show("POST", "/auth/delete-account", { email: "bek@mail.kg", password: "qwerty000" });
  await show("POST", "/auth/delete-account", { email: "bek@mail.kg", password: "qwerty789" });
  await show("POST", "/auth/login", { email: "bek@mail.kg", password: "qwerty789" }, login);
  await show("GET", "/members", undefined, list);

  await app.close();
}
main();
