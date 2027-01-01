// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api собирает проект, поднимает приложение на свободном порту,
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


// заказ: «Заказ #3 · Айпери · 2 поз. · 300 сом · courier · Бишкек, Токтогула 1 · new»
const order: Pick = (d) => (d?.total !== undefined ? "Заказ #" + d.id + " · " + d.customer + " · " + d.positions + " поз. · " + d.total + " сом · " + d.delivery + (d.address ? " · " + d.address : "") + " · " + d.status : plain(d, undefined as any));
// правка заказа: «Айпери К. · +996700123456»
const contact: Pick = (d) => (d?.phone ? d.customer + " · " + d.phone : plain(d, undefined as any));
// документация: адреса и поля позиции, если они описаны
const docs: Pick = (d) => (d?.openapi ? "OpenAPI: " + d.info.title + " · " + Object.keys(d.paths).sort().join(", ") + " · позиция: " + (Object.keys(d.components?.schemas?.OrderItemDto?.properties ?? {}).join(", ") || "не описана") : plain(d, undefined as any));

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

  // шаг 1
  await show("PATCH", "/orders/1/status", { status: "lost" }, order);
  await show("PATCH", "/orders/1/status", { status: "paid", total: 1 }, order);
  await show("PATCH", "/orders/1/status", { status: "paid" }, order);
  // шаг 2
  const pickup = { customer: "Бекзат", phone: "+996555000111", delivery: "pickup", items: [{ productId: 3, qty: 1 }] };
  await show("POST", "/orders", pickup, order);
  await show("POST", "/orders", { customer: "Б", phone: "0555000111", delivery: "drone", items: [] }, order);
  await show("POST", "/orders", { ...pickup, phone: "+9965550001112" }, order);
  // шаг 3
  const courier = { customer: "Айпери", phone: "+996700123456", delivery: "courier", address: "Бишкек, Токтогула 1", items: [{ productId: 1, qty: 3 }, { productId: 2, qty: 1 }] };
  await show("POST", "/orders", { ...courier, address: undefined }, order);
  await show("POST", "/orders", courier, order);
  // шаг 4
  await show("POST", "/orders", { ...pickup, items: [{ productId: 1, qty: 11 }, { productId: "x", qty: 1 }] }, order);
  await show("POST", "/orders", { ...pickup, items: [{ productId: 1, qty: 0 }] }, order);
  await show("POST", "/orders", { ...pickup, items: [{ productId: 1, qty: 1, price: 1 }] }, order);
  await show("POST", "/orders", { ...pickup, items: [{ productId: 99, qty: 1 }] }, order);
  await show("POST", "/orders", { ...pickup, items: [{ productId: 1, qty: 10 }] }, order);
  // шаг 5
  await show("GET", "/orders");
  await show("GET", "/orders?minTotal=600");
  await show("GET", "/orders?minTotal=0");
  await show("GET", "/orders?status=paid");
  await show("GET", "/orders?status=paid&minTotal=300");
  await show("GET", "/orders?status=lost");
  await show("GET", "/orders?minTotal=-5");
  await show("GET", "/orders?minTotal=много");
  // шаг 6
  await show("PATCH", "/orders/3", { customer: "Айпери К." }, contact);
  await show("PATCH", "/orders/3", { phone: "123" }, contact);
  await show("PATCH", "/orders/3", { total: 1 }, contact);
  await show("PATCH", "/orders/99", { customer: "Айпери" }, contact);
  await show("PATCH", "/orders/2/status", { status: "shipped" }, order);
  await show("PATCH", "/orders/2", { phone: "+996555000222" }, contact);
  // бонус
  await show("GET", "/docs-json", undefined, docs);

  await app.close();
}
main();
