// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api -- 3   ← номер этапа, до которого проверять (по умолчанию 6)
// ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту, отправляет запросы
// и печатает ответы. Сравните с «Проверка:» в MARATHON.md.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

try { process.loadEnvFile?.(".env"); } catch { /* нет файла */ }

const UPTO = Number(process.argv[2] ?? 6);
type Pick = (d: any) => string;
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : JSON.stringify(d);
const product: Pick = (d) => (d?.title ? `${d.title}: ${d.available ? "есть" : "стоп-лист"}` : plain(d));
const products: Pick = (d) => (Array.isArray(d) ? `${d.length} шт., в стоп-листе: ${d.filter((p) => !p.available).map((p) => p.title).join(", ") || "—"}` : plain(d));
const created: Pick = (d) => (d?.number ? `заказ №${d.number}, ${d.total} сом` : plain(d));
const order: Pick = (d) => (d?.number ? `№${d.number} · ${d.status} · ${d.customer?.name} · ${d.items?.map((i: any) => i.qty + "×" + i.title).join(", ")}` : plain(d));
const orders: Pick = (d) => (Array.isArray(d) ? `${d.length} шт.: ` + ["new", "cooking", "ready", "done", "canceled"].map((s) => `${s} ${d.filter((o) => o.status === s).length}`).join(", ") : plain(d));
let token = "";
const session: Pick = (d) => (d?.token ? ((token = d.token), `${d.user.name} · ${d.user.role} · есть passwordHash: ${"passwordHash" in d.user}`) : plain(d));
const stats: Pick = (d) => (d?.revenue !== undefined ? `заказов ${d.orders}, выручка ${d.revenue}, средний чек ${d.avgCheck}, топ: ${d.top[0]?.title} ${d.top[0]?.qty}` : plain(d));

let base = "";
async function show(method: string, path: string, body?: unknown, pick: Pick = plain, headers: Record<string, string> = {}) {
  const init: RequestInit = { method, headers: { ...headers } };
  if (body !== undefined) {
    init.headers = { ...headers, "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  const res = await fetch(base + path, init);
  const text = await res.text();
  let summary = text;
  if ((res.headers.get("content-type") ?? "").includes("application/json")) {
    try { summary = pick(JSON.parse(text)); } catch { summary = "не JSON: " + text; }
  }
  console.log(`${method} ${path} → ${res.status}${summary ? " · " + summary : ""}`);
}

async function main() {
  const { AppModule } = await import("./app.module");
  const app = await NestFactory.create(AppModule, { logger: false });
  // CORS из main.ts здесь не работает — проверяем его отдельно через сам main.ts (этап 6)
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const auth = (t: string): Record<string, string> => (UPTO >= 3 ? { Authorization: "Bearer " + t } : {});
  const login = async (email: string, password: string) => { await show("POST", "/auth/login", { email, password }, session); return auth(token); };

  console.log("── Этап 0");
  await show("GET", "/health");
  if (UPTO < 1) return app.close();

  let staff: Record<string, string> = {};
  if (UPTO >= 3) {
    console.log("── (вход для проверок этапов 1–2)");
    staff = await login("barista@zerno.kg", "zerno123");
  }

  console.log("── Этап 1 · меню");
  await show("GET", "/products", undefined, products);
  await show("PATCH", "/products/6", { available: true }, product, staff);
  await show("PATCH", "/products/6", { available: "да" }, plain, staff);
  await show("PATCH", "/products/6", { available: false, price: 1 }, plain, staff);
  await show("PATCH", "/products/99", { available: true }, plain, staff);
  await show("PATCH", "/products/6", { available: false }, product, staff);
  if (UPTO < 2) return app.close();

  console.log("── Этап 2 · заказ гостя");
  const guest = { customer: { name: " Айпери ", phone: "+996 700 123 456" }, delivery: "pickup" };
  await show("POST", "/orders", { ...guest, items: [{ productId: 2, qty: 2 }, { productId: 10, qty: 1 }] }, created);
  await show("POST", "/orders", { ...guest, items: [{ productId: 2, qty: 1, price: 1 }] }, created);
  await show("POST", "/orders", { ...guest, items: [] }, created);
  await show("POST", "/orders", { ...guest, delivery: "delivery", items: [{ productId: 1, qty: 1 }] }, created);
  await show("POST", "/orders", { ...guest, items: [{ productId: 1, qty: 21 }] }, created);
  await show("POST", "/orders", { ...guest, items: [{ productId: 6, qty: 1 }] }, created);
  await show("POST", "/orders", { ...guest, items: [{ productId: 99, qty: 1 }] }, created);
  await show("POST", "/orders", { customer: { name: "Б", phone: "12" }, delivery: "pickup", items: [{ productId: 1, qty: 1 }] }, created);
  if (UPTO < 3) return app.close();

  console.log("── Этап 3 · вход");
  await show("PATCH", "/products/1", { available: false });
  await show("GET", "/auth/me");
  await show("POST", "/auth/login", { email: "barista@zerno.kg", password: "неверный" });
  await show("POST", "/auth/login", { email: "nobody@zerno.kg", password: "zerno123" });
  await show("GET", "/auth/me", undefined, (d) => (d?.email ? `${d.name} · ${d.role} · есть passwordHash: ${"passwordHash" in d}` : plain(d)), staff);
  await show("GET", "/auth/me", undefined, plain, { Authorization: "Bearer abc.def.ghi" });
  await show("GET", "/products", undefined, products);
  if (UPTO < 4) return app.close();

  console.log("── Этап 4 · доска");
  await show("GET", "/orders");
  await show("GET", "/orders", undefined, orders, staff);
  await show("GET", "/orders/8", undefined, order, staff);
  await show("PATCH", "/orders/8/status", { status: "cooking" }, order, staff);
  await show("PATCH", "/orders/8/status", { status: "cooking" }, order, staff);
  await show("PATCH", "/orders/8/status", { status: "flying" }, order, staff);
  await show("PATCH", "/orders/1/status", { status: "new" }, order, staff);
  await show("GET", "/orders/999", undefined, order, staff);
  if (UPTO < 5) return app.close();

  console.log("── Этап 5 · статистика");
  await show("GET", "/stats/today", undefined, stats, staff);
  const admin = await login("admin@zerno.kg", "admin123");
  await show("GET", "/stats/today", undefined, stats, admin);
  await app.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
