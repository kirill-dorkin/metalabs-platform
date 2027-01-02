import { TIMES, type Booking } from "./store";

export function check(name: unknown, time: unknown, bookings: Booking[]): string {
  if (typeof name !== "string" || name.trim().length < 2) return "Имя от двух букв";
  if (typeof time !== "string" || !TIMES.includes(time)) return "Такого времени нет";
  if (bookings.some((booking) => booking.time === time)) return "Это время занято";
  return "";
}
