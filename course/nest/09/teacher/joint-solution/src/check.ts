// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";
import { PrismaService } from "./prisma/prisma.service";
import { seed } from "./seed";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


const counts: Pick = (d) => (Array.isArray(d) ? d.map((c: any) => c.name + " (" + c._count?.products + ")").join(", ") : plain(d, undefined as any));
const product: Pick = (d) => (d?.price !== undefined ? "#" + d.id + " " + d.title + " · " + d.price + " сом" + (d.description ? " · " + d.description : "") : plain(d, undefined as any));
const page: Pick = (d) => (d?.items ? "стр. " + d.page + "/" + d.pages + " · " + d.items.map((x: any) => x.title).join(", ") + " (из " + d.total + ")" + (d.items.every((x: any) => x.description === undefined) ? " · без описаний" : "") : plain(d, undefined as any));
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
  await show("GET", "/categories", undefined, counts);
  await show("GET", "/products/1", undefined, product);
  await show("POST", "/products", { title: "Вафли", price: 95, categoryId: 2 }, product);
  await show("POST", "/products", { title: "В", price: 0, categoryId: 2 });
  await show("POST", "/products", { title: "Мяч", price: 500, categoryId: 9 });
  await show("PATCH", "/products/7", { price: 99 }, product);
  await show("PATCH", "/products/99", { price: 99 });
  await show("DELETE", "/products/7");
  await show("GET", "/products/7");
  await show("GET", "/products?page=2&limit=2", undefined, page);
  await show("GET", "/products?q=Ко", undefined, page);
  await show("POST", "/products/bulk", [{ title: "Мармелад", price: 70, categoryId: 3 }, { title: "Пирог", price: 250, categoryId: 3 }], raw);
  await show("GET", "/categories", undefined, counts);
  // сид ещё раз — дублей быть не должно
  await seed(app.get(PrismaService));
  console.log("— сид запущен повторно —");
  await show("GET", "/categories", undefined, counts);

  await app.close();
}
main();
