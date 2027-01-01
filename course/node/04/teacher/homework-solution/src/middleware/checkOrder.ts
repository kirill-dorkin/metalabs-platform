// Проверка тела заказа
import type { RequestHandler } from "express";
import { HttpError } from "./errors";

export const checkOrder: RequestHandler = (req, res, next) => {
  const { productId, qty } = req.body;
  const ok = [productId, qty].every((n) => Number.isInteger(n) && n > 0);
  if (!ok) return next(new HttpError(400, "Нужны productId и qty"));
  next();
};
