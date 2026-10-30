// Схемы бронирования
import { z } from "zod";

const number = () => z.coerce.number({ invalid_type_error: "Должно быть число" });

export const BookingSchema = z.object({
  name: z.string({ required_error: "Нужно имя" }).trim().min(1, "Нужно имя"),
  guests: z.number().int().min(1, "От 1 до 8 гостей").max(8, "От 1 до 8 гостей"),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Время в формате ЧЧ:ММ"),
});
export type BookingInput = z.infer<typeof BookingSchema>;

export const BookingQuery = z.object({ time: z.string().optional(), guests: number().int().optional() });
export const IdParams = z.object({ id: number().int().positive() });
