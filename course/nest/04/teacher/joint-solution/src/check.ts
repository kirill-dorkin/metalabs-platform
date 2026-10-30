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


const page: Pick = (d) => (d?.items ? "стр. " + d.page + "/" + d.pages + " · " + d.items.map((x: any) => x.title).join(", ") + " (из " + d.total + ")" : plain(d, undefined as any));
const product: Pick = (d) => (d?.category ? d.title + " · " + d.price + " сом · " + d.category : plain(d, undefined as any));
// документация: заголовок и пути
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

  await show("POST", "/products", { title: "Вафли", price: 95, category: "snacks" }, product);
  await show("POST", "/products", { title: "В", price: -5, category: "toys" });
  await show("POST", "/products", { title: "Сок", price: "90", category: "drinks" });
  await show("POST", "/products", { title: "Сок", price: 90, category: "drinks", admin: true });
  await show("PATCH", "/products/1", { price: 70 }, product);
  await show("PATCH", "/products/1", { price: 0 });
  await show("GET", "/products?page=2&limit=2", undefined, page);
  await show("GET", "/products?category=drinks", undefined, page);
  await show("GET", "/products?page=0&limit=50");
  await show("GET", "/docs-json", undefined, docs);

  await app.close();
}
main();
