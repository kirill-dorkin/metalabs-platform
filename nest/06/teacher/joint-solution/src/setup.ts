// Настройки HTTP для всего приложения — вызываются в main.ts (и в проверке)
import { INestApplication } from "@nestjs/common";
import express from "express";
import helmet from "helmet";
import { join } from "node:path";

export const UPLOADS = join(process.cwd(), "uploads");

export function setupApp(app: INestApplication) {
  app.use(helmet());                                         // защитные заголовки
  app.enableCors({ origin: ["http://localhost:5173"] });     // только наш фронтенд
  app.use("/uploads", express.static(UPLOADS));              // раздаём загруженные файлы
}
