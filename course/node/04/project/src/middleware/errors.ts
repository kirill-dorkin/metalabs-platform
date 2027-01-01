// Ошибки в одном месте, как на слайде: HttpError знает свой код, обработчик отвечает
import type { ErrorRequestHandler, RequestHandler } from "express";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const notFound: RequestHandler = (req, res, next) => {
  next(new HttpError(404, "Такого адреса нет"));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.log("[ошибка] " + err.message);
  res.status(500).json({ error: "Ошибка сервера" });
};
