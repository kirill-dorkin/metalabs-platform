// БОНУС: фабрика проверки тела запроса
import type { RequestHandler } from "express";
import { HttpError } from "./errors";

export const validate = (check: (body: any) => string | null): RequestHandler =>
  (req, res, next) => {
    const message = check(req.body ?? {});
    if (message) return next(new HttpError(400, message));
    next();
  };
