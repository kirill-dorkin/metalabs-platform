// Node.js #4 · Самостоятельно · Задачи по слоям — решение
import express from "express";
import { errorHandler, notFound } from "./middleware/errors";
import { requestId } from "./middleware/requestId";
import { todosRouter } from "./todos/todos.routes";

export function createApp() {
  const app = express();
  app.use(requestId);
  app.use(express.json());
  app.use("/todos", todosRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
