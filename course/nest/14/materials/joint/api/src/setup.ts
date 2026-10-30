// Общая настройка приложения — и для main.ts, и для check.ts
import { INestApplication, ValidationPipe } from "@nestjs/common";

export function setupApp(app: INestApplication) {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  // ШАГ 1: префикс /api и CORS для http://localhost:5173 — по ТЗ в TASK.ts
}
