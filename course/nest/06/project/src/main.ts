import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import express from "express";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { GIFS } from "./wall/wall.service";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // защитные заголовки. upgradeInsecureRequests выключен: на своём компьютере адрес http, а не https
  app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
  app.use("/files", express.static(GIFS));
  await app.listen(3000);
  console.log("Стена гифок: http://localhost:3000");
}
bootstrap();
