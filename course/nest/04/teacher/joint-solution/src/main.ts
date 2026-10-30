// Запуск приложения — готовый файл, НЕ трогаем.
// npm start — собрать (tsc) и запустить: http://localhost:3000, документация — /docs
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
