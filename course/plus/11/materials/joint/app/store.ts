// Готовый файл: записи лежат в bookings.json. Удалите его, чтобы начать с чистого листа.
import { readFile, writeFile } from "node:fs/promises";

export type Booking = { name: string; time: string };

export const TIMES = ["10:00", "11:00", "12:00", "14:00", "15:00"];

export async function readBookings(): Promise<Booking[]> {
  try {
    return JSON.parse(await readFile("bookings.json", "utf8"));
  } catch {
    return [{ name: "Эрлан", time: "11:00" }];
  }
}

export async function saveBookings(bookings: Booking[]) {
  await writeFile("bookings.json", JSON.stringify(bookings, null, 2));
}
