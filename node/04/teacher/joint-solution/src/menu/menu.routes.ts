// Пути → контроллер
import express from "express";
import { requireKey } from "../middleware/apiKey";
import { menuController } from "./menu.controller";

export const menuRouter = express.Router();
menuRouter.get("/", menuController.list);
menuRouter.get("/:id", menuController.get);
menuRouter.post("/", requireKey, menuController.create);
