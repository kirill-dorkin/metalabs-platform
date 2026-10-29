// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { JwtService } from "@nestjs/jwt";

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
const me: Pick = (d) => (d?.email ? "это " + d.name + " · " + d.email : plain(d, undefined as any));
const notes: Pick = (d) => (Array.isArray(d) ? d.length + " шт." + (d.length ? " · " + d.map((n: any) => n.text).join(", ") : "") : d?.text ? "заметка #" + d.id + ": " + d.text : plain(d, undefined as any));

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
  await show("GET", "/health");
  await show("POST", "/auth/register", { email: "aiperi@mail.kg", name: "Айпери", password: "secret123" });
  await show("POST", "/auth/register", { email: "bek@mail.kg", name: "Бекзат", password: "qwerty789" });
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "secret123" }, tok);
  const p = payload(token);
  console.log("внутри: " + JSON.stringify({ sub: p.sub, email: p.email }) + " · живёт " + (p.exp - p.iat) / 60 + " мин · пароля нет ✓");
  await show("GET", "/auth/me", undefined, me);
  await show("GET", "/auth/me", undefined, me, bearer(token));
  // подделка: меняем sub на 2, подпись оставляем старую
  const forged = [parts(token)[0], Buffer.from(JSON.stringify({ ...p, sub: 2 })).toString("base64url"), parts(token)[2]].join(".");
  await show("GET", "/auth/me", undefined, me, bearer(forged));
  const old = await app.get(JwtService).signAsync({ sub: 1, email: "aiperi@mail.kg" }, { expiresIn: -10 });
  await show("GET", "/auth/me", undefined, me, bearer(old));
  const aiperi = token;
  await show("POST", "/notes", { text: "Купить хлеб" }, notes, bearer(aiperi));
  await show("POST", "/notes", { text: "Сделать ДЗ" }, notes, bearer(aiperi));
  await show("POST", "/auth/login", { email: "bek@mail.kg", password: "qwerty789" }, tok);
  const bek = token;
  await show("GET", "/notes", undefined, notes, bearer(bek));
  await show("DELETE", "/notes/1", undefined, notes, bearer(bek));
  await show("DELETE", "/notes/1", undefined, notes, bearer(aiperi));
  await show("GET", "/notes", undefined, notes, bearer(aiperi));

  await app.close();
}
main();
