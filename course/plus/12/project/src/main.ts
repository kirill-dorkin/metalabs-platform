import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ["warn", "error"] });
  app.useStaticAssets("public"); // страница вечеринки: public/index.html
  await app.listen(3000);
  console.log("Вечеринка: http://localhost:3000");
}
bootstrap();
