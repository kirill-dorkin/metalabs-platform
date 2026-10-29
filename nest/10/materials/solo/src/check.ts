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


const seats: Pick = (d) => (Array.isArray(d) ? d.map((e: any) => e.title + " (" + e.seats + ")").join(", ") : plain(d, undefined as any));
const booking: Pick = (d) => (d?.event ? d.user + " → " + d.event.title : d?.bookings ? d.title + " · записаны: " + (d.bookings.map((b: any) => b.user).join(", ") || "никто") : plain(d, undefined as any));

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
  const as = (user: string) => ({ "x-user": user });
  await show("GET", "/events", undefined, seats);
  await show("POST", "/events/1/book", undefined, booking, as("aiperi"));
  await show("POST", "/events/1/book", undefined, booking, as("aiperi"));
  await show("GET", "/events", undefined, seats);
  await show("POST", "/events/1/book", undefined, booking, as("bek"));
  await show("POST", "/events/1/book", undefined, booking, as("mira"));
  await show("DELETE", "/events/1/book", undefined, plain, as("aiperi"));
  await show("DELETE", "/events/1/book", undefined, plain, as("aiperi"));
  await show("GET", "/events", undefined, seats);
  await show("GET", "/events/1", undefined, booking);
  await show("POST", "/events/9/book", undefined, booking, as("bek"));

  await app.close();
}
main();
