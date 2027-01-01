// Node.js #5 · Самостоятельно · Надёжная обратная связь — решение
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { z } from "zod";
import { errorHandler, HttpError, notFound } from "./errors";
import { validateBody, validateParams } from "./validate";

const FeedbackSchema = z.object({
  name: z.string({ required_error: "Нужно имя" }).trim().min(2, "Минимум 2 символа").max(50),
  email: z.string({ required_error: "Нужен email" }).email("Неверный email"),
  message: z
    .string({ required_error: "Нужен текст" })
    .trim()
    .min(10, "Минимум 10 символов")
    .max(500)
    .transform((s) => s.replace(/<[^>]*>/g, "")),
  rating: z.number({ required_error: "Нужна оценка" }).int().min(1, "От 1 до 5").max(5, "От 1 до 5"),
  website: z.string().max(0, "Похоже на бота").optional(),
});
type Feedback = z.infer<typeof FeedbackSchema> & { id: number };

const IdParams = z.object({ id: z.coerce.number({ invalid_type_error: "Должно быть число" }).int().positive() });

const toPublic = ({ id, name, message, rating }: Feedback) => ({ id, name, message, rating });

export function createApp() {
  const items: Feedback[] = [];
  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: "10kb" }));

  const postLimit = rateLimit({
    windowMs: 60_000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Слишком много отзывов" },
  });

  app.post("/feedback", postLimit, validateBody(FeedbackSchema), (req, res) => {
    const item = { id: items.length + 1, ...(req.body as z.infer<typeof FeedbackSchema>) };
    items.push(item);
    res.status(201).json({ id: item.id, name: item.name });
  });

  app.get("/feedback", (req, res) => {
    res.json(items.map(toPublic));
  });

  app.get("/feedback/:id", validateParams(IdParams), (req, res) => {
    const { id } = res.locals.params;
    const item = items.find((f) => f.id === id);
    if (!item) throw new HttpError(404, "Нет отзыва " + id);
    res.json(toPublic(item));
  });

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
