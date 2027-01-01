import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ▸ 2
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));
  // ◂

  // страница с кнопками: рекорд можно отправить прямо из браузера
  const config = new DocumentBuilder().setTitle("Таблица рекордов «Змейки»").setVersion("1.0").build();
  SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, config));

  await app.listen(3000);
  console.log("Таблица рекордов: http://localhost:3000/records");
  console.log("Страница с кнопками: http://localhost:3000/docs");
}
bootstrap();
