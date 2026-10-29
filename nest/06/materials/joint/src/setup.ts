// Настройки HTTP для всего приложения — вызываются в main.ts (и в проверке). Дописываем по ТЗ.
import { INestApplication } from "@nestjs/common";
import { join } from "node:path";

export const UPLOADS = join(process.cwd(), "uploads");

export function setupApp(app: INestApplication) {
  // ШАГИ 1, 2, 5
}
