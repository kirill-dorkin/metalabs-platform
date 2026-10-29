// Ошибки: HttpError, 404 и общий обработчик (+ ошибки express.json)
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
  const type = (err as { type?: string }).type;
  if (type === "entity.parse.failed") return res.status(400).json({ error: "Неверный JSON" });
  if (type === "entity.too.large") return res.status(413).json({ error: "Слишком большой запрос" });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.log("[ошибка] " + err.message);
  res.status(500).json({ error: "Ошибка сервера" });
}
