// Настройки HTTP для всего приложения
import { INestApplication } from "@nestjs/common";
import helmet from "helmet";
import { join } from "node:path";

export const STORAGE = join(process.cwd(), "storage");

export function setupApp(app: INestApplication) {
  app.use(helmet());
}
