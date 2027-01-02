import { INestApplication, ValidationPipe } from "@nestjs/common";

// Общие настройки сервера. Их зовёт main.ts, и тест тоже должен их позвать
export function setupApp(app: INestApplication) {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
}
