// Node.js #5 · Домашнее задание · Надёжный API бронирования — решение
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { config } from "./config";
import { errorHandler, HttpError, notFound } from "./errors";
import { BookingQuery, BookingSchema, IdParams, type BookingInput } from "./schemas";
import { validateBody, validateParams, validateQuery } from "./validate";

type Booking = BookingInput & { id: number };

function requireKey(req: Request, res: Response, next: NextFunction) {
  if (req.get("x-api-key") !== config.apiKey) return next(new HttpError(401, "Нужен ключ API"));
  next();
}

export function createApp() {
  let bookings: Booking[] = [];
  let lastId = 0;

  const app = express();
  app.use(helmet());
  app.use(cors({ origin: config.origins }));
  app.use(express.json({ limit: "10kb" }));

  const writeLimit = rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Слишком много запросов" } });

  app.get("/bookings", validateQuery(BookingQuery), (req, res) => {
    const { time, guests } = res.locals.query as { time?: string; guests?: number };
    res.json(bookings.filter((b) => (!time || b.time === time) && (!guests || b.guests === guests)));
  });

  app.post("/bookings", writeLimit, requireKey, validateBody(BookingSchema), (req, res) => {
    const data = req.body as BookingInput;
    if (bookings.some((b) => b.time === data.time)) throw new HttpError(409, "Время " + data.time + " уже занято");
    const booking = { id: ++lastId, ...data };
    bookings = [...bookings, booking];
    res.status(201).json(booking);
  });

  app.delete("/bookings/:id", requireKey, validateParams(IdParams), (req, res) => {
    bookings = bookings.filter((b) => b.id !== res.locals.params.id);
    res.status(204).end();
  });

  app.get("/boom", () => {
    throw new Error("пароль от базы: qwerty");
  });

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
