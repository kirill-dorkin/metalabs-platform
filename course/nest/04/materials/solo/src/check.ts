// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — собирает проект, поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";
import { setupSwagger } from "./swagger";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


// пользователь: «#1 Айпери · aiperi@mail.kg»; пароль в ответе — ошибка
const user: Pick = (d) => (d?.email ? "#" + d.id + " " + d.name + " · " + d.email + (d.age ? " · " + d.age + " лет" : "") + (d.password !== undefined ? " · ПАРОЛЬ В ОТВЕТЕ!" : "") : plain(d, undefined as any));
// список: «1 шт.», пароль хотя бы у одного это ошибка
const users: Pick = (d) => plain(d, undefined as any) + (Array.isArray(d) && d.some((u) => u.password !== undefined) ? " · ПАРОЛЬ В ОТВЕТЕ!" : "");
const docs: Pick = (d) => (d?.openapi ? "OpenAPI: " + d.info.title + " · " + Object.keys(d.paths).join(", ") : plain(d, undefined as any));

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
  setupSwagger(app);
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;

  await show("POST", "/users", { name: "Айпери", email: "aiperi@mail.kg", password: "secret123" }, user);
  await show("POST", "/users", { name: "Б", email: "not-email", password: "short" }, user);
  await show("POST", "/users", { name: "Айпери 2", email: "aiperi@mail.kg", password: "another123" }, user);
  await show("POST", "/users", { name: "Бекзат", email: "bek@mail.kg", password: "qwerty789", age: 15, role: "admin" }, user);
  await show("POST", "/users", { name: "Бекзат", email: "bek@mail.kg", password: "qwerty789", age: 15 }, user);
  await show("PATCH", "/users/1", { name: "Айпери И.", age: 16 }, user);
  await show("PATCH", "/users/1", { email: "new@mail.kg" }, user);
  await show("GET", "/users?minAge=16", undefined, users);
  await show("GET", "/users?minAge=abc", undefined, users);
  await show("GET", "/docs-json", undefined, docs);

  await app.close();
}
main();
