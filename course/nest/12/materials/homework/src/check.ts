// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту,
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


// вход выдаёт пару: access (JWT) + refresh (случайная строка)
const parts = (t: string) => t.split(".");
const payload = (t: string) => JSON.parse(Buffer.from(parts(t)[1], "base64url").toString());
let access = "", refresh = "";
const take = (d: any, note = "") => {
  access = d.accessToken; refresh = d.refreshToken;
  const p = payload(access);
  return "access " + (p.exp - p.iat) / 60 + " мин + refresh" + note;
};
const pair: Pick = (d) => (d?.accessToken ? take(d) : plain(d, undefined as any));
// /auth/refresh: новая пара, и refresh обязан смениться (ротация)
const rotate: Pick = (d) => (d?.accessToken ? take(d, d.refreshToken !== refresh ? " · refresh сменился ✓" : " · ⚠ refresh тот же") : plain(d, undefined as any));
const me: Pick = (d) => (d?.email ? "это " + d.name + " · " + d.email : plain(d, undefined as any));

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
  // модель RefreshToken появится в ШАГЕ 1 — до этого TypeScript её не знает, поэтому any
  const db: any = new PrismaClient();
  const sessions = async (userId = 1) => {
    const rows = await db.refreshToken.findMany({ where: { userId } });
    const plainInDb = rows.some((r: any) => r.tokenHash === refresh);
    console.log("в базе: сессий " + rows.length + (plainInDb ? " · ⚠ токен лежит открыто" : " · только хэши ✓"));
  };
  // ШАГ 1
  await show("POST", "/auth/register", { email: "aiperi@mail.kg", name: "Айпери", password: "secret123" });
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "secret123" }, pair);
  await sessions();
  const first = refresh;
  await show("POST", "/auth/refresh", { refreshToken: first }, rotate);
  await show("POST", "/auth/refresh", { refreshToken: first }, rotate);
  await sessions();
  // ШАГ 2
  await show("POST", "/auth/logout", { refreshToken: refresh });
  await show("POST", "/auth/refresh", { refreshToken: refresh }, rotate);
  const old = "old-token-from-last-month";
  const sha = createHash("sha256").update(old).digest("hex");
  await db.refreshToken.create({ data: { userId: 1, tokenHash: sha, expiresAt: new Date(Date.now() - 86_400_000) } });
  await show("POST", "/auth/refresh", { refreshToken: old }, rotate);
  await sessions();
  // ШАГ 3
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "secret123" }, pair);
  await show("GET", "/me", undefined, me);
  await show("GET", "/me", undefined, me, bearer(access));
  await show("PATCH", "/me", { name: "А" }, me, bearer(access));
  await show("PATCH", "/me", { name: "Айпери К." }, me, bearer(access));
  // ШАГ 4: вошли ещё с телефона — две сессии
  const laptop = refresh;
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "secret123" }, pair);
  await sessions();
  await show("POST", "/me/password", { oldPassword: "wrong-pass", newPassword: "newsecret456" }, plain, bearer(access));
  await show("POST", "/me/password", { oldPassword: "secret123", newPassword: "newsecret456" }, plain, bearer(access));
  await show("POST", "/auth/refresh", { refreshToken: laptop }, rotate);
  await sessions();
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "secret123" }, pair);
  await show("POST", "/auth/login", { email: "aiperi@mail.kg", password: "newsecret456" }, pair);
  await db.$disconnect();

  await app.close();
}
main();
