// Запуск приложения — готовый файл. На этапе 6 добавите сюда CORS.
// npm start — миграции, сборка (tsc) и сервер: http://localhost:3000
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";

// секреты из файла .env (JWT_SECRET, DATABASE_URL) — встроено в Node 20.12+
try { process.loadEnvFile?.(".env"); } catch { /* нет файла — берём из окружения */ }

async function bootstrap() {
  const { AppModule } = await import("./app.module"); // после .env — модули читают process.env при загрузке
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.PORT ?? 3000); // хостинг (Render) сам задаёт PORT
  await app.listen(port);
  console.log(`Сервер: http://localhost:${port}`);
}
bootstrap();
