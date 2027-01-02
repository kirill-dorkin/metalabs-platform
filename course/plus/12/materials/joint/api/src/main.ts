// Запуск приложения: готовый файл, его не трогаем.
// npm start соберёт проект (tsc) и запустит сервер: http://localhost:3000
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(3000);
  console.log("Сервер: http://localhost:3000");
}
bootstrap();
