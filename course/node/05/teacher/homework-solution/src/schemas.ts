// Схемы: бронь, фильтры списка и номер из адреса
import { z } from "zod";

const GUESTS = "От 1 до 8 гостей";
const TIME = "Время в формате ЧЧ:ММ";

export const BookingSchema = z.object({
  name: z.string({ required_error: "Нужно имя" }).trim().min(1, "Нужно имя"),
  guests: z.number({ required_error: GUESTS, invalid_type_error: GUESTS }).int(GUESTS).min(1, GUESTS).max(8, GUESTS),
  time: z.string({ required_error: TIME }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, TIME),
});

const fromUrl = z.coerce.number({ invalid_type_error: "Должно быть число" });
export const BookingQuery = z.object({ time: z.string().optional(), guests: fromUrl.optional() });
export const IdParams = z.object({ id: fromUrl });
