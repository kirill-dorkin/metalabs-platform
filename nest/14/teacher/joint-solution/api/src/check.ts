// ═══ Проверка API — готовый файл, НЕ трогаем ═══
// npm run check:api — пересоздаёт базу (миграции + сид), поднимает API и спрашивает его, как это делает браузер.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

try { process.loadEnvFile?.(".env"); } catch { /* нет файла */ }

let base = "";
// предварительный запрос браузера (preflight): «можно ли со страницы origin сделать POST?»
async function preflight(origin: string) {
  const res = await fetch(base + "/api/tasks", { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "POST" } });
  console.log("OPTIONS /api/tasks с " + origin + " → " + res.status + " · разрешено: " + (res.headers.get("access-control-allow-origin") ?? "нет"));
}

async function main() {
  const { AppModule } = await import("./app.module");
  const { setupApp } = await import("./setup");
  const app = await NestFactory.create(AppModule, { logger: false });
  setupApp(app);
  await app.listen(0);
  base = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  await preflight("http://localhost:5173");
  await preflight("http://evil.example");
  for (const path of ["/api/tasks", "/tasks"]) {
    const res = await fetch(base + path);
    const data = await res.json();
    console.log("GET " + path + " → " + res.status + " · " + (Array.isArray(data) ? data.length + " шт." : data.message));
  }
  await app.close();
}
main();
