// Ключ API — готовый файл (как на уроке)
import type { NextFunction, Request, Response } from "express";
import { HttpError } from "./errors";

export function requireKey(req: Request, res: Response, next: NextFunction) {
  if (req.get("x-api-key") !== "secret") return next(new HttpError(401, "Нужен ключ API"));
  next();
}
