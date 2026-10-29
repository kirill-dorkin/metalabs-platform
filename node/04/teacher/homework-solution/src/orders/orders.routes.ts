// Маршруты и контроллер заказов
import express from "express";
import { requireKey } from "../middleware/apiKey";
import { asyncHandler } from "../middleware/asyncHandler";
import { validate } from "../middleware/validate";
import { ordersService } from "./orders.service";

const isPositiveInt = (v: unknown) => Number.isInteger(v) && (v as number) > 0;

export const ordersRouter = express.Router();
ordersRouter.get("/", asyncHandler(async (req, res) => res.json(await ordersService.list())));
ordersRouter.get("/:id", asyncHandler(async (req, res) => res.json(await ordersService.get(Number(req.params.id)))));
ordersRouter.post(
  "/",
  requireKey,
  validate((b) => (isPositiveInt(b.productId) && isPositiveInt(b.qty) ? null : "Нужны productId и qty")),
  asyncHandler(async (req, res) => res.status(201).json(await ordersService.create(req.body)))
);
ordersRouter.delete(
  "/:id",
  requireKey,
  asyncHandler(async (req, res) => {
    await ordersService.cancel(Number(req.params.id));
    res.status(204).end();
  })
);
