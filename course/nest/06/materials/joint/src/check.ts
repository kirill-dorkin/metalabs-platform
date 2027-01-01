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


// заголовки безопасности и CORS
const secure: Pick = (d, res) => plain(d, res) + " · nosniff " + (res.headers.get("x-content-type-options") === "nosniff" ? "✓" : "нет") + " · X-Powered-By " + (res.headers.get("x-powered-by") ? "есть" : "нет");
const cors: Pick = (d, res) => plain(d, res) + " · CORS: " + (res.headers.get("access-control-allow-origin") ?? "нет");
const saved: Pick = (d) => (d?.url ? hideId(d.url) + " · " + d.size + " байт · " + d.type : plain(d, undefined as any));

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

  await show("GET", "/", undefined, secure);
  await show("GET", "/", undefined, cors, { Origin: "http://localhost:5173" });
  await show("GET", "/", undefined, cors, { Origin: "https://evil.example" });
  for (let i = 0; i < 4; i++) await show("GET", "/ping");
  await upload("/avatar");
  await upload("/avatar", { name: "notes.txt", type: "text/plain", size: 20 });
  await upload("/avatar", { name: "big.png", type: "image/png", bytes: png(200 * 1024) });
  let url = "";
  await upload("/avatar", { name: "me.png", type: "image/png", bytes: png(1024) }, (d, r) => { url = d.url; return saved(d, r); });
  if (url) {
    const r = await fetch(base + url);
    console.log("GET " + hideId(url) + " → " + r.status + " · " + r.headers.get("content-type") + " · " + (await r.arrayBuffer()).byteLength + " байт");
  } else console.log("GET картинки: адреса пока нет");
  await upload("/avatar", { name: "fake.png", type: "image/png", bytes: new TextEncoder().encode("это текст, а не картинка") }, saved);
  await upload("/avatar", { name: "../../server.png", type: "image/png", bytes: png(512) }, saved);

  await app.close();
}
main();
