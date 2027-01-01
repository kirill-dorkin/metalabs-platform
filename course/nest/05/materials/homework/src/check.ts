// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api собирает проект, поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";

type Pick = (body: any) => string;

// что лежит в data
function inside(data: any): string {
  if (Array.isArray(data)) return typeof data[0] === "string" ? data.join("; ") : data.length + " шт.";
  return data?.usd ? "USD " + data.usd + " · расчётов: " + data.calls : JSON.stringify(data);
}
// успех: «data: …»; ошибка: её текст в любом формате
const short: Pick = (b) =>
  b && typeof b === "object" && "data" in b ? "data: " + inside(b.data)
  : b?.text ?? b?.message ?? "нет поля data: " + JSON.stringify(b);
// ответ целиком
const full: Pick = (b) => JSON.stringify(b);

let base = "";
async function show(path: string, key?: string, pick: Pick = short) {
  const res = await fetch(base + path, { headers: key ? { "x-api-key": key } : {} });
  const text = await res.text();
  let body: unknown = text;
  try { body = JSON.parse(text); } catch { /* ответ не JSON: покажем текст */ }
  const who = !key ? "без ключа" : key === "secret" ? "с ключом" : "с ключом " + key;
  console.log("GET " + path + " " + who + " → " + res.status + " · " + pick(body));
}

async function main() {
  const app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;

  // шаг 1
  await show("/health", "secret");
  await show("/orders", "secret");
  // шаг 2
  await show("/orders");
  await show("/orders", "12345");
  await show("/orders", "old-shop");
  await show("/orders", "courier-7");
  // шаг 3
  await show("/health");
  await show("/rates");
  await show("/errors");
  // шаг 4
  await show("/orders/ORD-2", "secret");
  await show("/orders/2", "secret");
  await show("/orders/ORD-0", "secret");
  await show("/orders/ORD-два", "secret");
  await show("/orders/ORD-1.5", "secret");
  await show("/orders/ABC-2", "secret");
  await show("/orders/ORD-9", "secret");
  // шаг 5
  await show("/orders/ORD-9", "secret", full);
  await show("/orders", undefined, full);
  // шаг 6
  await show("/boom", undefined, full);
  await show("/orders/ORD-9", "secret");
  await show("/errors", "secret");
  // бонус
  await show("/rates");

  await app.close();
}
main();
