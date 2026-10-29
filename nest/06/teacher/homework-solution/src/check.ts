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


const secure: Pick = (d, res) => plain(d, res) + " · nosniff " + (res.headers.get("x-content-type-options") === "nosniff" ? "✓" : "нет") + " · X-Powered-By " + (res.headers.get("x-powered-by") ? "есть" : "нет");
const product: Pick = (d) => (d?.gallery ? d.title + " · " + (d.image ? hideId(d.image) : "без картинки") + (d.gallery.length ? " · галерея: " + d.gallery.length : "") : hideId(plain(d, undefined as any)));
const jpg = (size: number) => { const b = new Uint8Array(size).fill(2); b.set([0xff, 0xd8, 0xff, 0xe0]); return b; };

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

// несколько файлов в поле "files"
async function uploadMany(path: string, files: { name: string; type: string; bytes: Uint8Array }[], pick: Pick) {
  const form = new FormData();
  for (const f of files) form.append("files", new Blob([f.bytes], { type: f.type }), f.name);
  const res = await fetch(base + path, { method: "POST", body: form });
  const text = await res.text();
  let summary = text;
  try { summary = pick(JSON.parse(text), res); } catch { /* текст */ }
  console.log("POST " + path + " (" + files.length + " файла) → " + res.status + " · " + summary);
}
async function getFile(url: string) {
  const r = await fetch(base + url);
  const size = (await r.arrayBuffer()).byteLength;
  console.log("GET " + hideId(url) + " → " + r.status + (r.ok ? " · " + r.headers.get("content-type") + " · " + size + " байт" : ""));
}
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
  let first = "";
  await upload("/products/1/image", { name: "tea.png", type: "image/png", bytes: png(2048) }, (d, r) => { first = d.image; return product(d, r); });
  await getFile(first);
  await upload("/products/1/image", { name: "fake.png", type: "image/png", bytes: new TextEncoder().encode("это текст, а не картинка") }, product);
  await upload("/products/1/image", { name: "big.jpg", type: "image/jpeg", bytes: jpg(400 * 1024) }, product);
  await upload("/products/1/image", { name: "tea2.jpg", type: "image/jpeg", bytes: jpg(1000) }, product);
  await getFile(first);
  await upload("/products/9/image", { name: "x.png", type: "image/png", bytes: png(100) }, product);
  const four = [1, 2, 3, 4].map((n) => ({ name: n + ".png", type: "image/png", bytes: png(100) }));
  await uploadMany("/products/2/gallery", four, product);
  await uploadMany("/products/2/gallery", four.slice(0, 2), product);
  await show("DELETE", "/products/1/image");
  await show("GET", "/products/1", undefined, product);

  await app.close();
}
main();
