// Слой правил: проверки и «не найдено», без HTTP-ответов
import { HttpError } from "../middleware/errors";
import { menuRepository } from "./menu.repository";

export const menuService = {
  list(max?: number) {
    const all = menuRepository.findAll();
    return max ? all.filter((d) => d.price <= max) : all;
  },
  get(id: number) {
    const drink = menuRepository.findById(id);
    if (!drink) throw new HttpError(404, "Нет напитка " + id);
    return drink;
  },
  create(body: { title?: unknown; price?: unknown }) {
    const { title, price } = body;
    if (typeof title !== "string" || !title.trim() || typeof price !== "number" || price <= 0) {
      throw new HttpError(400, "Нужны title и price");
    }
    return menuRepository.create({ title: title.trim(), price });
  },
};
