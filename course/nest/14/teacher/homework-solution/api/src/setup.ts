// Общая настройка приложения — и для main.ts, и для check.ts
import { INestApplication, ValidationPipe } from "@nestjs/common";

export function setupApp(app: INestApplication) {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  // все адреса API — с /api: фронтенд и бэкенд не путаются
  app.setGlobalPrefix("api");
  // браузеру со страницы http://localhost:5173 можно ходить в этот API
  app.enableCors({ origin: ["http://localhost:5173"] });
}
