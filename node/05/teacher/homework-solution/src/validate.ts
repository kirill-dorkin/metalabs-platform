// Middleware проверки: тело, строка запроса, параметры
import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";

const fieldsOf = (error: z.ZodError) => Object.fromEntries(error.issues.map((i) => [i.path.join("."), i.message]));

export const validateBody = (schema: z.ZodTypeAny) => (req: Request, res: Response, next: NextFunction) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ error: "Ошибка в данных", fields: fieldsOf(result.error) });
  req.body = result.data;
  next();
};

export const validateQuery = (schema: z.ZodTypeAny) => (req: Request, res: Response, next: NextFunction) => {
  const result = schema.safeParse(req.query);
  if (!result.success) return res.status(400).json({ error: "Ошибка в данных", fields: fieldsOf(result.error) });
  res.locals.query = result.data;
  next();
};

export const validateParams = (schema: z.ZodTypeAny) => (req: Request, res: Response, next: NextFunction) => {
  const result = schema.safeParse(req.params);
  if (!result.success) return res.status(400).json({ error: "Ошибка в данных", fields: fieldsOf(result.error) });
  res.locals.params = result.data;
  next();
};
