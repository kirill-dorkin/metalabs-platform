// Запуск приложения: готовый файл, НЕ трогаем.
// npm start соберёт код и запустит сервер: http://localhost:3000
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(3000);
  console.log("Сервер: http://localhost:3000");
}
bootstrap();
