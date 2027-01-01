import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  // logger: в терминале только предупреждения и ошибки, без строк о запуске
  const app = await NestFactory.create(AppModule, { logger: ["warn", "error"] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(3000);
  console.log("Стена открыта: http://localhost:3000");
}
bootstrap();
