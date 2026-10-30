// Схемы данных: проверка и типы из одного места
import { z } from "zod";

const number = (msg = "Должно быть число") => z.coerce.number({ invalid_type_error: msg });

export const DrinkSchema = z.object({
  title: z.string().trim().min(2, "Минимум 2 символа"),
  price: z.number({ invalid_type_error: "Должно быть число" }).int().positive("Цена больше 0"),
});
export type DrinkInput = z.infer<typeof DrinkSchema>;

export const MenuQuery = z.object({ max: number().positive().optional() });
export const IdParams = z.object({ id: number().int().positive() });
