// Правила товаров: готовый файл, не меняйте (дописать его можно в бонусе)
import { HttpError } from "../middleware/errors";
import { productsRepository } from "./products.repository";

export const productsService = {
  list: () => productsRepository.findAll(),
  async get(id: number) {
    const product = await productsRepository.findById(id);
    if (!product) throw new HttpError(404, "Нет товара " + id);
    return product;
  },
  // БОНУС: привоз товара
  async supply(id: number, qty: number) {
    await this.get(id);
    return productsRepository.changeStock(id, qty);
  },
};
