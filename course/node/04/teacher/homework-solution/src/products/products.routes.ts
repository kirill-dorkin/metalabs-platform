// Маршруты и контроллеры товаров
import express from "express";
import { asyncHandler } from "../middleware/asyncHandler";
import { productsService } from "./products.service";

export const productsRouter = express.Router();

productsRouter.get("/", asyncHandler(async (req, res) => {
  res.json(await productsService.list());
}));

productsRouter.get("/:id", asyncHandler(async (req, res) => {
  res.json(await productsService.get(Number(req.params.id)));
}));

// БОНУС: привоз товара
import { requireKey } from "../middleware/apiKey";
import { validate } from "../middleware/validate";

const needQty = (b: any) => (Number.isInteger(b.qty) && b.qty > 0 ? null : "Нужно qty");

productsRouter.post("/:id/supply", requireKey, validate(needQty), asyncHandler(async (req, res) => {
  res.json(await productsService.supply(Number(req.params.id), req.body.qty));
}));
