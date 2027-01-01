// Правила заказов: склад, сумма, отмена
import { HttpError } from "../middleware/errors";
import { productsRepository } from "../products/products.repository";
import { productsService } from "../products/products.service";
import { ordersRepository } from "./orders.repository";

export const ordersService = {
  list: () => ordersRepository.findAll(),
  async get(id: number) {
    const order = await ordersRepository.findById(id);
    if (!order) throw new HttpError(404, "Нет заказа " + id);
    return order;
  },
  async create(productId: number, qty: number) {
    const { title, price, stock } = await productsService.get(productId);
    if (qty > stock) throw new HttpError(409, "Не хватает на складе: " + title);
    await productsRepository.changeStock(productId, -qty);
    return ordersRepository.create({ productId, title, qty, total: price * qty });
  },
  async cancel(id: number) {
    const order = await this.get(id);
    await ordersRepository.remove(id);
    await productsRepository.changeStock(order.productId, order.qty);
  },
};
