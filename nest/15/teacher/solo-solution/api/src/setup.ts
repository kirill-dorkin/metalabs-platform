// Общая настройка: префикс /api и CORS для страницы http://localhost:5173 (урок 14)
import { INestApplication } from "@nestjs/common";

export function setupApp(app: INestApplication) {
  app.setGlobalPrefix("api");
  app.enableCors({ origin: ["http://localhost:5173"] });
}
