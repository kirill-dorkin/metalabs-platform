// Маршруты и контроллеры заказов
import express from "express";
import { requireKey } from "../middleware/apiKey";
import { asyncHandler } from "../middleware/asyncHandler";
import { checkOrder } from "../middleware/checkOrder";
import { ordersService } from "./orders.service";

export const ordersRouter = express.Router();

ordersRouter.get("/", asyncHandler(async (req, res) => {
  res.json(await ordersService.list());
}));

ordersRouter.get("/:id", asyncHandler(async (req, res) => {
  res.json(await ordersService.get(Number(req.params.id)));
}));

ordersRouter.post("/", requireKey, checkOrder, asyncHandler(async (req, res) => {
  const { productId, qty } = req.body;
  res.status(201).json(await ordersService.create(productId, qty));
}));

ordersRouter.delete("/:id", requireKey, asyncHandler(async (req, res) => {
  await ordersService.cancel(Number(req.params.id));
  res.status(204).end();
}));
