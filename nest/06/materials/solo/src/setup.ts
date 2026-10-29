// Настройки HTTP — вызываются в main.ts (и в проверке). Дописываем по ТЗ.
import { INestApplication } from "@nestjs/common";
import { join } from "node:path";

export const STORAGE = join(process.cwd(), "storage");

export function setupApp(app: INestApplication) {
  // ШАГ 1
}
