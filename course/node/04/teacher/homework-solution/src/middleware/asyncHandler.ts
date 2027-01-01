// Ошибка async-маршрута → в обработчик ошибок
import type { Request, RequestHandler, Response } from "express";

type AsyncRoute = (req: Request, res: Response) => Promise<unknown>;

export const asyncHandler = (fn: AsyncRoute): RequestHandler =>
  (req, res, next) => {
    fn(req, res).catch(next);
  };
