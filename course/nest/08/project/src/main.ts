import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

// при ошибке в терминале видно причину, без длинного списка файлов
Error.stackTraceLimit = 0;

async function bootstrap() {
  // logger: в терминале только предупреждения и ошибки, без строк о запуске
  const app = await NestFactory.create(AppModule, { logger: ["warn", "error"] });
  await app.listen(3000);
  console.log("Пульт диджея: http://localhost:3000");
}
bootstrap();
