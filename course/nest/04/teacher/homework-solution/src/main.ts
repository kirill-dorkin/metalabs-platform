// Запуск приложения: готовый файл, НЕ трогаем.
// npm start собирает (tsc) и запускает: http://localhost:3000, документация после бонуса: /docs
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { setupSwagger } from "./swagger";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupSwagger(app);
  await app.listen(3000);
  console.log("Сервер: http://localhost:3000 · документация: http://localhost:3000/docs");
}
bootstrap();
