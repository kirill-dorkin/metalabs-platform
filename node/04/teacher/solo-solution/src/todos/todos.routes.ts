// Пути задач — /stats до /:id
import express from "express";
import { todosController } from "./todos.controller";

export const todosRouter = express.Router();
todosRouter.get("/", todosController.list);
todosRouter.get("/stats", todosController.stats);
todosRouter.get("/:id", todosController.get);
todosRouter.post("/", todosController.create);
todosRouter.patch("/:id/done", todosController.complete);
todosRouter.delete("/:id", todosController.remove);
