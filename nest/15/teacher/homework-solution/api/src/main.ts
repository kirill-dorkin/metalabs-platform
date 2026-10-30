// Запуск API — готовый файл, НЕ трогаем.
// npm start — миграции, сборка и запуск: http://localhost:3000 (адреса API начинаются с /api)
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

// секреты из файла .env (JWT_SECRET) — до загрузки модулей
try { process.loadEnvFile?.(".env"); } catch { /* нет файла — берём из окружения */ }

async function bootstrap() {
  const { AppModule } = await import("./app.module");
  const { setupApp } = await import("./setup");
  const app = await NestFactory.create(AppModule);
  setupApp(app);
  await app.listen(Number(process.env.PORT ?? 3000));
  console.log("Сервер: http://localhost:" + (app.getHttpServer().address() as AddressInfo).port);
}
bootstrap();
