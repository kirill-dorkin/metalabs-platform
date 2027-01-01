// Ошибки из Node.js #4: HttpError с кодом, ответ 404 и общий обработчик.
// Последняя строка обработчика выдаёт клиенту лишнее: это шаг 1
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
  res.status(500).json({ error: err.message });
};
