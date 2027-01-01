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
const tok: Pick = (d) => (d?.accessToken ? ((token = d.accessToken), "токен: " + parts(d.accessToken).length + " части через точку") : plain(d, undefined as any));
const me: Pick = (d) => (d?.email ? "это " + d.name + (d._count ? " · записей: " + d._count.entries : "") : plain(d, undefined as any));
const entry: Pick = (d) => (Array.isArray(d) ? d.length + " шт." : d?.mood ? "запись #" + d.id + " · настроение " + d.mood : plain(d, undefined as any));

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
  await show("POST", "/auth/register", { email: "aiperi@mail.kg", name: "Айпери", password: "secret123" });
  await show("POST", "/auth/register", { email: "bek@mail.kg", name: "Бекзат", password: "qwerty789" });
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "secret123" }, tok);
  const aiperi = token;
  await show("POST", "/entries", { text: "Сегодня был хороший день", mood: 5 }, entry);
  await show("POST", "/entries", { text: "Сегодня был хороший день", mood: 5 }, entry, bearer(aiperi));
  await show("POST", "/entries", { text: "Странный день", mood: 9 }, entry, bearer(aiperi));
  await show("POST", "/auth/login", { email: "bek@mail.kg", password: "qwerty789" }, tok);
  const bek = token;
  await show("GET", "/entries/1", undefined, entry, bearer(bek));
  await show("PATCH", "/entries/1", { mood: 1 }, entry, bearer(bek));
  await show("PATCH", "/entries/1", { mood: 4 }, entry, bearer(aiperi));
  // вторая запись Айпери: список просят оба, чужих записей в нём нет
  await show("POST", "/entries", { text: "Дождь весь день", mood: 3 }, entry, bearer(aiperi));
  await show("GET", "/entries", undefined, entry, bearer(aiperi));
  await show("GET", "/entries/1", undefined, entry, bearer(aiperi));
  await show("GET", "/entries", undefined, entry, bearer(bek));
  await show("GET", "/auth/me", undefined, me, bearer(aiperi));

  await app.close();
}
main();
