// Запуск приложения — готовый файл, НЕ трогаем.
// npm start — миграции, сборка (tsc) и сервер: http://localhost:3000
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";

// секреты из файла .env (JWT_SECRET) — встроено в Node 20.12+
try { process.loadEnvFile?.(".env"); } catch { /* нет файла — берём из окружения */ }

async function bootstrap() {
  const { AppModule } = await import("./app.module"); // после .env — модули читают process.env при загрузке
  const app = await NestFactory.create(AppModule);
  await app.listen(3000);
  console.log("Сервер: http://localhost:3000");
}
bootstrap();
