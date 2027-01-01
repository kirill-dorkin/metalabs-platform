// Сверяет тело запроса со схемой: не подошло, ответ 400 и ошибки по полям
import type { RequestHandler } from "express";
import type { z } from "zod";

export const check = (schema: z.ZodTypeAny): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: "На горки нельзя",
        fields: result.error.flatten().fieldErrors,
      });
    }
    req.body = result.data;
    next();
  };
