// Ошибки — готовый файл (как на уроке): HttpError, 404 и обработчик
import type { NextFunction, Request, Response } from "express";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function notFound(req: Request, res: Response, next: NextFunction) {
  next(new HttpError(404, "Не найдено"));
}

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.log("[ошибка] " + err.message);
  res.status(500).json({ error: "Ошибка сервера" });
}
