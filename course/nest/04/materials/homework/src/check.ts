// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — собирает проект, поднимает приложение на свободном порту,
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


// заказ: «Заказ #1 · Айпери · 2 поз. · 300 сом · courier · new»
const order: Pick = (d) => (d?.total !== undefined ? "Заказ #" + d.id + " · " + d.customer + " · " + d.positions + " поз. · " + d.total + " сом · " + d.delivery + " · " + d.status : plain(d, undefined as any));
const docs: Pick = (d) => (d?.openapi ? "OpenAPI: " + d.info.title + " · " + Object.keys(d.paths).join(", ") : plain(d, undefined as any));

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

  const ok = { customer: "Айпери", phone: "+996700123456", delivery: "courier", address: "Бишкек, Токтогула 1", items: [{ productId: 1, qty: 3 }, { productId: 2, qty: 1 }] };
  await show("POST", "/orders", ok, order);
  await show("POST", "/orders", { customer: "Айпери", phone: "0700123456", delivery: "drone", items: [] }, order);
  await show("POST", "/orders", { ...ok, address: undefined }, order);
  await show("POST", "/orders", { customer: "Бекзат", phone: "+996555000111", delivery: "pickup", items: [{ productId: 3, qty: 1 }] }, order);
  await show("POST", "/orders", { ...ok, items: [{ productId: 1, qty: 20 }, { productId: "x", qty: 1 }] }, order);
  await show("POST", "/orders", { ...ok, items: [{ productId: 99, qty: 1 }] }, order);
  await show("POST", "/orders", { ...ok, items: [{ productId: 1, qty: 1, price: 1 }] }, order);
  await show("PATCH", "/orders/1/status", { status: "paid" }, order);
  await show("PATCH", "/orders/1/status", { status: "lost" }, order);
  await show("GET", "/orders?status=paid");
  await show("GET", "/orders?minTotal=-5");
  await show("GET", "/docs-json", undefined, docs);

  await app.close();
}
main();
