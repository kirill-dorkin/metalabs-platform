// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";
import { PrismaService } from "./prisma/prisma.service";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


// читатель; если в ответе есть PIN или хэш, это ошибка
const reader: Pick = (d) => (d?.card ? "#" + d.id + " " + d.name + " · " + d.card + (d.pinHash !== undefined || d.pin !== undefined ? " · ⚠ PIN В ОТВЕТЕ" : " · без PIN ✓") : plain(d, undefined as any));
const login: Pick = (d) => (d?.card ? "вход: " + d.name : plain(d, undefined as any));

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
  const prisma = app.get(PrismaService);
  // хэши прямо из базы; таблицы ещё нет или никто не записан: пустой список
  const hashes = async () => (await prisma.$queryRaw<{ pinHash: string }[]>`SELECT pinHash FROM Reader ORDER BY id`.catch(() => [])).map((r) => r.pinHash);
  const pin = "481516", newPin = "234242";

  // шаг 2
  await show("POST", "/auth/register", { card: "KG-1042", name: "Айпери", pin }, reader);
  await show("POST", "/auth/register", { card: "KG-1042", name: "Двойник", pin: "777777" }, reader);
  await show("POST", "/auth/register", { card: "1042", name: "Б", pin: "12" }, reader);
  const [hash] = await hashes();
  console.log("в базе: " + (!hash ? "читателя ещё нет" : hash.startsWith("$2") ? hash.slice(0, 7) + "… (" + hash.length + " символов), PIN нет ✓" : "не хэш ⚠ " + hash.slice(0, 20)));
  // шаг 3
  await show("POST", "/auth/register", { card: " kg-2077 ", name: "Бекзат", pin }, reader);
  await show("POST", "/auth/register", { card: "kg-1042", name: "Двойник", pin }, reader);
  const [first, second] = await hashes();
  console.log("одинаковые PIN → " + (!second ? "второго читателя ещё нет" : "хэши " + (first !== second ? "разные ✓" : "одинаковые ⚠")));
  // шаг 4
  await show("POST", "/auth/login", { card: " kg-1042", pin }, login);
  await show("POST", "/auth/login", { card: "KG-1042", pin: "000000" }, login);
  await show("POST", "/auth/login", { card: "KG-9999", pin }, login);
  await show("GET", "/readers/1", undefined, reader);
  // шаг 5
  await show("PATCH", "/readers/1/pin", { oldPin: "000000", newPin });
  await show("PATCH", "/readers/1/pin", { oldPin: pin, newPin });
  await show("POST", "/auth/login", { card: "KG-1042", pin }, login);
  await show("POST", "/auth/login", { card: "KG-1042", pin: newPin }, login);

  await app.close();
}
main();
