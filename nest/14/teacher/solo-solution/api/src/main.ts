// Запуск API — готовый файл, НЕ трогаем.
// npm start — миграции, сборка и запуск: http://localhost:3000 (адреса API начинаются с /api)
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { AppModule } from "./app.module";
import { setupApp } from "./setup";

try { process.loadEnvFile?.(".env"); } catch { /* нет файла — берём из окружения */ }

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupApp(app);
  await app.listen(Number(process.env.PORT ?? 3000));
  console.log("Сервер: http://localhost:" + (app.getHttpServer().address() as AddressInfo).port);
}
bootstrap();
