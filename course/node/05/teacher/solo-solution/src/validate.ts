// Middleware проверки: тело, строка запроса, параметры
import type { RequestHandler } from "express";
import type { z } from "zod";

export const validateBody = (schema: z.ZodTypeAny): RequestHandler => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ error: "Ошибка в данных", fields: result.error.flatten().fieldErrors });
  req.body = result.data;
  next();
};

export const validateQuery = (schema: z.ZodTypeAny): RequestHandler => (req, res, next) => {
  const result = schema.safeParse(req.query);
  if (!result.success) return res.status(400).json({ error: "Ошибка в данных", fields: result.error.flatten().fieldErrors });
  res.locals.query = result.data;
  next();
};

export const validateParams = (schema: z.ZodTypeAny): RequestHandler => (req, res, next) => {
  const result = schema.safeParse(req.params);
  if (!result.success) return res.status(400).json({ error: "Ошибка в данных", fields: result.error.flatten().fieldErrors });
  res.locals.params = result.data;
  next();
};
