// API бронирования столиков. Задание: src/TASK.ts
import express from "express";
import { errorHandler, notFound } from "./errors";

type Booking = { id: number; name: string; guests: number; time: string };

export function createApp() {
  let bookings: Booking[] = [];

  const app = express();
  app.use(express.json());

  app.get("/bookings", (req, res) => {
    res.json(bookings);
  });

  // для шага 1: внутри сервера что-то сломалось
  app.get("/boom", () => {
    throw new Error("пароль от базы: qwerty");
  });

  // незнакомый адрес и ошибки: стоят последними
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
