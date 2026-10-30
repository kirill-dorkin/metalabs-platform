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


const stock: Pick = (d) => (Array.isArray(d) && d[0]?.stock !== undefined ? d.map((p: any) => p.title + " (" + p.stock + ")").join(", ") : plain(d, undefined as any));
const order: Pick = (d) => (d?.total !== undefined ? "Заказ #" + d.id + " · " + d.customer + " · " + (d.items ? (d.items[0]?.product ? d.items.map((i: any) => i.product.title + " × " + i.qty).join(", ") : d.items.length + " поз.") + " · " : "") + d.total + " сом · " + d.status : plain(d, undefined as any));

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
  const buy = (customer: string, items: [number, number][]) => ({ customer, items: items.map(([productId, qty]) => ({ productId, qty })) });
  await show("GET", "/products", undefined, stock);
  await show("POST", "/orders", buy("Айпери", [[1, 2], [3, 1]]), order);
  await show("GET", "/products", undefined, stock);
  await show("POST", "/orders", buy("Бекзат", [[1, 1], [2, 10]]), order);
  await show("GET", "/products", undefined, stock);
  await show("POST", "/orders", buy("Бекзат", [[9, 1]]), order);
  await show("GET", "/orders/1", undefined, order);
  // два покупателя одновременно берут по 3 кофе, а на складе 5
  const [a, b] = await Promise.all([
    fetch(base + "/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(buy("Нурлан", [[2, 3]])) }),
    fetch(base + "/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(buy("Мира", [[2, 3]])) }),
  ]);
  console.log("2 заказа одновременно → " + [a.status, b.status].sort().join(" и "));
  await show("GET", "/products", undefined, stock);
  await show("POST", "/orders/1/cancel", undefined, order);
  await show("POST", "/orders/1/cancel", undefined, order);
  await show("GET", "/products", undefined, stock);
  await show("GET", "/orders");

  await app.close();
}
main();
