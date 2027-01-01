// Node.js #5 · Домашнее задание · Надёжный API бронирования: решение
import cors from "cors";
import express, { type RequestHandler } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { config } from "./config";
import { errorHandler, HttpError, notFound } from "./errors";
import { BookingQuery, BookingSchema, IdParams } from "./schemas";
import { validate } from "./validate";

type Booking = { id: number; name: string; guests: number; time: string };

const requireKey: RequestHandler = (req, res, next) => {
  if (req.get("x-api-key") !== config.apiKey) throw new HttpError(401, "Нужен ключ API");
  next();
};

export function createApp() {
  let bookings: Booking[] = [];
  let lastId = 0;

  const app = express();
  app.use(helmet());
  app.use(cors({ origin: config.origins }));
  app.use(express.json({ limit: "10kb" }));

  const writeLimit = rateLimit({
    windowMs: 60_000,
    limit: 10,
    message: { error: "Слишком много запросов" },
  });

  const checkTime = (time: string, id = 0) => {
    if (bookings.some((b) => b.time === time && b.id !== id)) throw new HttpError(409, "Время " + time + " уже занято");
  };

  const findBooking = (id: number) => {
    const booking = bookings.find((b) => b.id === id);
    if (!booking) throw new HttpError(404, "Нет брони " + id);
    return booking;
  };

  app.get("/bookings", validate("query", BookingQuery), (req, res) => {
    const { time, guests } = res.locals.query;
    res.json(bookings.filter((b) => (time === undefined || b.time === time) && (guests === undefined || b.guests === guests)));
  });

  app.post("/bookings", writeLimit, requireKey, validate("body", BookingSchema), (req, res) => {
    checkTime(res.locals.body.time);
    const booking = { id: ++lastId, ...res.locals.body };
    bookings.push(booking);
    res.status(201).json(booking);
  });

  app.delete("/bookings/:id", requireKey, validate("params", IdParams), (req, res) => {
    const booking = findBooking(res.locals.params.id);
    bookings = bookings.filter((b) => b !== booking);
    res.status(204).end();
  });

  app.get("/boom", () => {
    throw new Error("пароль от базы: qwerty");
  });

  // ── БОНУС · перенести бронь ──
  app.patch("/bookings/:id", requireKey, validate("params", IdParams), validate("body", BookingSchema.partial()), (req, res) => {
    const booking = findBooking(res.locals.params.id);
    if (res.locals.body.time) checkTime(res.locals.body.time, booking.id);
    Object.assign(booking, res.locals.body);
    res.json(booking);
  });

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
