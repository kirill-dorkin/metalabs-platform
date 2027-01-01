// Настройки HTTP: их вызывают main.ts и проверка. Дописывайте по ТЗ.
import { INestApplication } from "@nestjs/common";
import { join } from "node:path";

// папка для картинок. Сначала её нет
export const IMAGES = join(process.cwd(), "images");

export function setupApp(app: INestApplication) {
  // ШАГИ 1 и 3
}
