// Настройки HTTP для всего приложения
import { INestApplication } from "@nestjs/common";
import express from "express";
import helmet from "helmet";
import { join } from "node:path";

export const IMAGES = join(process.cwd(), "images");

export function setupApp(app: INestApplication) {
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })); // картинки покажет и фронтенд на другом порту
  app.enableCors({ origin: ["http://localhost:5173", "http://localhost:5174"] });
  app.use("/images", express.static(IMAGES));
}
