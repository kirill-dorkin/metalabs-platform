// Node.js #4 · Практика · Меню по слоям — решение (сборка приложения)
import express from "express";
import { errorHandler, notFound } from "./middleware/errors";
import { logger } from "./middleware/logger";
import { menuRouter } from "./menu/menu.routes";

export function createApp() {
  const app = express();
  app.use(logger);
  app.use(express.json());
  app.use("/menu", menuRouter);
  app.get("/boom", () => {
    throw new Error("Сломалось");
  });
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
