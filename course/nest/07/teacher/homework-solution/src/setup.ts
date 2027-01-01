// Общие настройки HTTP и документация — для main.ts и проверки
import { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";

export function setupApp(app: INestApplication) {
  app.use(helmet());
  app.enableCors({ origin: ["http://localhost:5173"] });
  const config = new DocumentBuilder().setTitle("Кинотека API").setVersion("1.0").addApiKey({ type: "apiKey", name: "x-api-key", in: "header" }, "key")
    .addApiKey({ type: "apiKey", name: "x-user", in: "header" }, "user").build();
  SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, config));
}
