// Запуск приложения: готовый файл, его не трогаем.
// npm start соберёт проект (tsc) и запустит сервер вместе со страницей: http://localhost:3000
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useStaticAssets("public"); // готовая страница чата: public/index.html
  await app.listen(3000);
  console.log("Чат поддержки: http://localhost:3000");
}
bootstrap();
