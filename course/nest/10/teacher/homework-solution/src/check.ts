// ═══ Проверка API: готовый файл, НЕ трогаем ═══
// npm run check:api ПЕРЕСОЗДАЁТ базу (миграции + сид), поднимает приложение на свободном порту,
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

const wallets: Pick = (d, res) => (Array.isArray(d) && d[0]?.balance !== undefined ? d.map((w: any) => w.name + " (" + w.balance + ")").join(", ") : plain(d, res));
const transfer: Pick = (d, res) => (d?.amount !== undefined ? "Перевод #" + d.id + " · " + d.amount + " сом" : plain(d, res));
const bill: Pick = (d, res) => (d?.status ? "Счёт #" + d.id + " · " + d.title + " · " + d.total + " сом · " + d.status : plain(d, res));
// новый счёт печатается вместе с долями
const shares: Pick = (d, res) => bill(d, res) + (d?.status ? " · доли: " + (d.shares?.map((s: any) => s.amount).join(", ") ?? "нет") : "");
// мои счета: «#2 Такси · refunded · Бек 50, Нурлан 50»
const mine: Pick = (d, res) => (!Array.isArray(d) ? plain(d, res) : d.map((b: any) => {
  const keys = Object.keys(b).sort().join(", ");
  return keys !== "id, people, status, title" ? "поля: " + keys : "#" + b.id + " " + b.title + " · " + b.status + " · " + b.people.map((p: any) => p.name + " " + p.amount).join(", ");
}).join("; ") || "пусто");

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
  // logger: причина ответа 500 видна в терминале
  const app = await NestFactory.create(AppModule, { logger: ["error"] });
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const send = (fromId: number, toId: number, amount: number) => ({ fromId, toId, amount });
  // шаг 1
  await show("GET", "/wallets", undefined, wallets);
  // шаг 2: Айпери переводит Беку 200. Кошельков 8 и 9 нет
  await show("POST", "/transfers", send(1, 2, 200), transfer);
  await show("GET", "/wallets", undefined, wallets);
  await show("POST", "/transfers", send(2, 9, 100), transfer);
  await show("POST", "/transfers", send(8, 2, 100), transfer);
  await show("GET", "/wallets", undefined, wallets);
  // шаг 3: у Миры 120 сомов, переводит 121, потом ровно 120
  await show("POST", "/transfers", send(3, 2, 121), transfer);
  await show("POST", "/transfers", send(3, 2, 120), transfer);
  // у Бека 620, и он дважды сразу нажимает «перевести 400»
  const both = await Promise.all([1, 2].map(() => fetch(base + "/transfers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(send(2, 1, 400)) })));
  console.log("2 перевода одновременно → " + both.map((r) => r.status).sort().join(" и "));
  await show("GET", "/wallets", undefined, wallets);
  // шаг 4: пицца на троих, такси на двоих, кино на одного
  await show("POST", "/bills", { title: "Пицца", total: 305, ownerId: 1, friendIds: [2, 3, 4] }, shares);
  await show("POST", "/bills", { title: "Такси", total: 99, ownerId: 1, friendIds: [2, 4] }, shares);
  await show("POST", "/bills", { title: "Кино", total: 50, ownerId: 2, friendIds: [3] }, shares);
  // шаг 5: за пиццу Бек может заплатить, а Мира нет
  const status = (id: number, to: string) => show("PATCH", "/bills/" + id + "/status", { status: to }, bill);
  await status(1, "paid");
  await show("GET", "/wallets", undefined, wallets);
  await status(2, "paid");
  await show("GET", "/wallets", undefined, wallets);
  await status(2, "new");
  await status(2, "refunded");
  await show("GET", "/wallets", undefined, wallets);
  await status(1, "cancelled");
  await status(1, "paid");
  await status(9, "paid");
  // шаг 6
  await show("GET", "/wallets/1/bills", undefined, mine);
  await show("GET", "/wallets/3/bills", undefined, mine);
  // бонус
  await show("POST", "/bills/2/repeat", undefined, shares);
  await show("POST", "/bills/9/repeat", undefined, shares);

  await app.close();
}
main();
