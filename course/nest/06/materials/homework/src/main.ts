// Запуск приложения: готовый файл, менять не нужно.
// npm start собирает проект (tsc) и запускает: http://localhost:3000
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { setupApp } from "./setup";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupApp(app);
  await app.listen(3000);
  console.log("Сервер: http://localhost:3000");
}
bootstrap();
