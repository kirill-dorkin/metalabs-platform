// Безопасный каркас команды — и для main.ts, и для check.ts
import { INestApplication, ValidationPipe } from "@nestjs/common";
import helmet from "helmet";

export function setupApp(app: INestApplication) {
  app.use(helmet()); // защитные заголовки (урок 6)
  app.enableCors({ origin: ["http://localhost:5173"] }); // только наша страница (урок 14)
  app.setGlobalPrefix("api");
  // лишние поля — 400: клиент не пришлёт role или isAdmin (урок 4)
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
}
