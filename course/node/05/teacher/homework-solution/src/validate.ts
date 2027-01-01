// Одна проверка на тело, строку запроса и номер: проверенное лежит в res.locals
import type { RequestHandler } from "express";
import type { z } from "zod";

export const validate = (part: "body" | "query" | "params", schema: z.ZodTypeAny): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      return res.status(400).json({ error: "Ошибка в данных", fields: result.error.flatten().fieldErrors });
    }
    res.locals[part] = result.data;
    next();
  };
