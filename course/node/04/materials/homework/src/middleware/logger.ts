// Лог запросов — готовый файл (как на уроке)
import type { NextFunction, Request, Response } from "express";

export function logger(req: Request, res: Response, next: NextFunction) {
  console.log("[лог] " + req.method + " " + req.originalUrl);
  next();
}
