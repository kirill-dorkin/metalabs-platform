// Ошибки: HttpError с кодом, ответ 404 и общий обработчик (+ ошибки express.json)
import type { ErrorRequestHandler, RequestHandler } from "express";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const notFound: RequestHandler = (req, res, next) => {
  next(new HttpError(404, "Не найдено"));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Неверный JSON" });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Слишком большой запрос" });
  console.log("[ошибка] " + err.message);
  res.status(500).json({ error: "Ошибка сервера" });
};
