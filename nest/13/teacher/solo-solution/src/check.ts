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
const me: Pick = (d) => (d?.email ? "это " + d.name + " · " + d.role : plain(d, undefined as any));
const posts: Pick = (d) => (Array.isArray(d) ? d.length + " шт." : d?.title ? "пост #" + d.id + ": " + d.title + (d.hidden ? " · скрыт" : "") : plain(d, undefined as any));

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
  await show("POST", "/auth/register", { email: "aiperi@mail.kg", name: "Айпери", password: "secret123" }, me);
  const aiperi = await login("aiperi@mail.kg", "secret123");
  await show("POST", "/posts", { title: "Мой первый пост", text: "Привет, блог!" }, posts);
  await show("POST", "/posts", { title: "Мой первый пост", text: "Привет, блог!" }, posts, aiperi);
  await show("POST", "/posts", { title: "Эй", text: "…" }, posts, aiperi);
  await show("GET", "/posts", undefined, posts, aiperi);
  // ШАГ 2
  await show("POST", "/auth/register", { email: "bek@mail.kg", name: "Бекзат", password: "qwerty789" }, me);
  const bek = await login("bek@mail.kg", "qwerty789");
  await show("PATCH", "/posts/1", { title: "Взломано" }, posts, bek);
  await show("PATCH", "/posts/1", { title: "Мой первый пост!" }, posts, aiperi);
  // ШАГ 3
  const moder = await login("moder@blog.kg", "moder12345");
  const admin = await login("admin@blog.kg", "admin12345");
  await show("POST", "/posts/1/hide", undefined, posts, bek);
  await show("POST", "/posts/1/hide", undefined, posts, moder);
  await show("GET", "/posts", undefined, posts, bek);
  await show("DELETE", "/posts/1", undefined, posts, moder);
  await show("DELETE", "/posts/1", undefined, posts, admin);
  await show("DELETE", "/posts/1", undefined, posts, admin);

  await app.close();
}
main();
