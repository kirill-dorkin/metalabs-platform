// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — собирает проект, поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";
import { setupApp } from "./setup";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);


const doc: Pick = (d) => (d?.title ? "#" + d.id + " " + d.title + " · " + d.size + " байт" : plain(d, undefined as any));
const pdf = (size: number) => { const b = new Uint8Array(size).fill(32); b.set([0x25, 0x50, 0x44, 0x46, 0x2d]); return b; }; // %PDF-

let base = "";

// загрузка файла: multipart/form-data, поле "file"
async function upload(path: string, file?: { name: string; type: string; size?: number; bytes?: Uint8Array }, pick: Pick = plain, field = "file") {
  const form = new FormData();
  if (file) {
    const bytes = file.bytes ?? new Uint8Array(file.size ?? 0).fill(7);
    form.append(field, new Blob([bytes], { type: file.type }), file.name);
  }
  const res = await fetch(base + path, { method: "POST", body: form });
  const text = await res.text();
  let summary = text;
  try { summary = pick(JSON.parse(text), res); } catch { /* текст */ }
  console.log("POST " + path + " (" + (file ? file.name + ", " + (file.bytes?.length ?? file.size) + " байт" : "без файла") + ") → " + res.status + (summary ? " · " + summary : ""));
}
// png: первые 8 байт — подпись формата, дальше что угодно
const png = (size: number) => { const b = new Uint8Array(size).fill(1); b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); return b; };
// случайное имя файла → <id>, чтобы вывод был одинаковым
const hideId = (s: string) => s.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "<id>");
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
  setupApp(app);
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;

  await upload("/docs", { name: "report.pdf", type: "application/pdf", bytes: pdf(3000) }, doc);
  await upload("/docs", { name: "photo.png", type: "image/png", bytes: png(500) }, doc);
  await upload("/docs", { name: "big.pdf", type: "application/pdf", bytes: pdf(3 * 1024 * 1024) }, doc);
  await show("GET", "/docs");
  const r = await fetch(base + "/docs/1/download");
  console.log("GET /docs/1/download → " + r.status + " · " + r.headers.get("content-type") + " · " + r.headers.get("content-disposition") + " · " + (await r.arrayBuffer()).byteLength + " байт");
  await show("DELETE", "/docs/1");
  await show("GET", "/docs/1/download");
  await upload("/docs", { name: "a.pdf", type: "application/pdf", bytes: pdf(100) }, doc);
  await upload("/docs", { name: "b.pdf", type: "application/pdf", bytes: pdf(100) }, doc);

  await app.close();
}
main();
