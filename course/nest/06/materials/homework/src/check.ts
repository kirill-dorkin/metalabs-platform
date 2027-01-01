// ═══ Проверка API: готовый файл, менять не нужно ═══
// npm run check:api собирает проект, поднимает приложение на свободном порту,
// отправляет запросы по шагам ТЗ и печатает ответы. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { readdir } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";
import { IMAGES, setupApp } from "./setup";

type Pick = (data: any, res: Response) => string;
// ошибки Nest: { statusCode, message, error } → текст message
const plain: Pick = (d) =>
  Array.isArray(d) ? d.length + " шт."
  : d?.statusCode ? (String(d.message).startsWith("Validation failed (expected type") ? "неподходящий тип файла" : Array.isArray(d.message) ? d.message.join("; ") : d.message)
  : d?.title ?? d?.name ?? JSON.stringify(d);

const secure: Pick = (d, res) => plain(d, res) + " · nosniff " + (res.headers.get("x-content-type-options") === "nosniff" ? "✓" : "нет") + " · X-Powered-By " + (res.headers.get("x-powered-by") ? "есть" : "нет");
const cors: Pick = (d, res) => plain(d, res) + " · CORS: " + (res.headers.get("access-control-allow-origin") ?? "нет");
const limit: Pick = (d, res) => plain(d, res) + " · лимит: " + (res.headers.get("x-ratelimit-limit") ?? "нет");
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
// png: первые 8 байт это подпись формата, дальше что угодно
const png = (size: number) => { const b = new Uint8Array(size).fill(1); b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); return b; };
// случайное имя файла меняем на <id>, чтобы вывод был одинаковым
const hideId = (s: string) => s.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "<id>");

// несколько файлов в поле "files"
async function uploadMany(path: string, files: { name: string; type: string; bytes: Uint8Array }[], pick: Pick, note = "") {
  const form = new FormData();
  for (const f of files) form.append("files", new Blob([f.bytes], { type: f.type }), f.name);
  const res = await fetch(base + path, { method: "POST", body: form });
  const text = await res.text();
  let summary = text;
  try { summary = pick(JSON.parse(text), res); } catch { /* текст */ }
  console.log("POST " + path + " (" + files.length + " файла" + note + ") → " + res.status + " · " + summary);
}
async function getFile(url: string) {
  if (!url) { console.log("GET картинки: адреса пока нет"); return; }
  const r = await fetch(base + url);
  const size = (await r.arrayBuffer()).byteLength;
  console.log("GET " + hideId(url) + " → " + r.status + (r.ok ? " · " + r.headers.get("content-type") + " · " + size + " байт · фронтенд покажет: " + (r.headers.get("cross-origin-resource-policy") === "cross-origin" ? "да" : "нет") : ""));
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

// сколько файлов лежит в папке images (папки ещё нет: ноль)
const count = async () => (await readdir(IMAGES).catch(() => [])).length;

async function main() {
  const before = await count();
  const files = async () => console.log("Новых файлов в папке images: " + ((await count()) - before));
  const app = await NestFactory.create(AppModule, { logger: false });
  setupApp(app);
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const fake = { name: "fake.png", type: "image/png", bytes: new TextEncoder().encode("это текст, а не картинка") };
  const big = { name: "big.jpg", type: "image/jpeg", bytes: jpg(400 * 1024) };

  // шаг 1
  await show("GET", "/", undefined, secure);
  await show("GET", "/", undefined, cors, { Origin: "http://localhost:5173" });
  await show("GET", "/", undefined, cors, { Origin: "http://localhost:5174" });
  await show("GET", "/", undefined, cors, { Origin: "https://evil.example" });
  // шаг 2
  await show("GET", "/", undefined, limit);
  await show("GET", "/health", undefined, limit);
  // шаг 3
  let first = "", second = "";
  await upload("/products/1/image", { name: "tea.png", type: "image/png", bytes: png(2048) }, (d, r) => { first = d.image; return product(d, r); });
  await getFile(first);
  await upload("/products/2/image", { name: "coffee.jpg", type: "image/jpeg", bytes: jpg(305_000) }, product);
  await upload("/products/1/image", undefined, product);
  await upload("/products/1/image", { name: "notes.txt", type: "text/plain", size: 20 }, product);
  await upload("/products/1/image", big, product);
  await upload("/products/1/image", fake, product);
  // шаг 4
  await getFile(first);
  await upload("/products/1/image", { name: "tea2.png", type: "image/png", bytes: jpg(1000) }, (d, r) => { second = d.image; return product(d, r); });
  await getFile(first);
  await upload("/products/9/image", { name: "x.png", type: "image/png", bytes: png(100) }, product);
  await files();
  // шаг 5
  const four = [1, 2, 3, 4].map((n) => ({ name: n + ".png", type: "image/png", bytes: png(100) }));
  await uploadMany("/products/2/gallery", four, product);
  await uploadMany("/products/2/gallery", [four[0], fake], product, ", второй: fake.png");
  await uploadMany("/products/2/gallery", [four[0], big], product, ", второй: big.jpg");
  await show("GET", "/products/2", undefined, product);
  await files();
  await uploadMany("/products/2/gallery", four.slice(0, 2), product);
  // шаг 6
  await show("DELETE", "/products/1/image");
  await show("DELETE", "/products/1/image", undefined, plain, { "x-api-key": "123" });
  await show("GET", "/products/1", undefined, product);
  await show("DELETE", "/products/1/image", undefined, plain, { "x-api-key": "secret" });
  await show("GET", "/products/1", undefined, product);
  await getFile(second);
  await show("DELETE", "/products/1/image", undefined, plain, { "x-api-key": "secret" });

  await app.close();
}
main();
