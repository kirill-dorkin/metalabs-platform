// Фабрика проверки тела запроса
import type { NextFunction, Request, Response } from "express";
import { HttpError } from "./errors";

export const validate = (check: (body: any) => string | null) => (req: Request, res: Response, next: NextFunction) => {
  const message = check(req.body ?? {});
  if (message) return next(new HttpError(400, message));
  next();
};
