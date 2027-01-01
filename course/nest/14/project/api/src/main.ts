// Сервер: npm start. Карта озера в браузере: http://localhost:3000/api/maps/issyk-kul
import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.enableCors({ origin: ["http://localhost:5173"] }); // без этой строки браузер не отдаст ответ странице
  app.useGlobalPipes(new ValidationPipe());
  await app.listen(3000);
  console.log("Сервер: http://localhost:3000/api");
}
bootstrap();
