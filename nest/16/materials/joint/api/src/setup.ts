// Общая настройка — и для main.ts, и для check.ts. ШАГ 1: helmet() и ValidationPipe — по ТЗ в TASK.ts
import { INestApplication } from "@nestjs/common";

export function setupApp(app: INestApplication) {
  app.enableCors({ origin: ["http://localhost:5173"] });
  app.setGlobalPrefix("api");
}
