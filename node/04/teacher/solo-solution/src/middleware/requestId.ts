// Номер каждого запроса — в заголовке ответа
import type { NextFunction, Request, Response } from "express";

let counter = 0;

export function requestId(req: Request, res: Response, next: NextFunction) {
  counter += 1;
  res.set("X-Request-Id", String(counter));
  next();
}
