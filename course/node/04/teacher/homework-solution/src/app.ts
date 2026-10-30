// Node.js #4 · Домашнее задание · API заказов по слоям — решение
import express from "express";
import { asyncHandler } from "./middleware/asyncHandler";
import { errorHandler, notFound } from "./middleware/errors";
import { logger } from "./middleware/logger";
import { ordersRouter } from "./orders/orders.routes";
import { productsRouter } from "./products/products.routes";

export function createApp() {
  const app = express();
  app.use(logger);
  app.use(express.json());
  app.use("/products", productsRouter);
  app.use("/orders", ordersRouter);
  app.get(
    "/crash",
    asyncHandler(async () => {
      throw new Error("База недоступна");
    })
  );
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
