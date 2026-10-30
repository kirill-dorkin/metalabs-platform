// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — собирает проект, поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.error?.message ? d.error.message
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


const note: Pick = (d) => (d?.owner ? "#" + d.id + " " + d.owner + ": " + d.text : plain(d, undefined as any));
const lines: Pick = (d) => (Array.isArray(d) ? d.length + " запросов · последний: " + d[d.length - 1] : plain(d, undefined as any));
const raw: Pick = (d) => JSON.stringify(d);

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
  await show("GET", "/notes");
  await show("POST", "/notes", { text: "Купить хлеб" }, note, as("aiperi"));
  await show("POST", "/notes", { text: "Сделать ДЗ" }, note, as("bek"));
  await show("GET", "/notes", undefined, plain, as("aiperi"));
  await show("DELETE", "/notes/1", undefined, plain, as("bek"));
  await show("DELETE", "/notes/1", undefined, plain, as("aiperi"));
  await show("GET", "/notes", undefined, plain, as("aiperi"));
  await show("DELETE", "/notes/abc", undefined, raw, as("aiperi"));
  await show("GET", "/logs", undefined, lines);

  await app.close();
}
main();
