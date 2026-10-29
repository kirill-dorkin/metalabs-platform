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
  async create({ productId, qty }: { productId: number; qty: number }) {
    const product = await productsService.get(productId);
    if (qty > product.stock) throw new HttpError(409, "Не хватает на складе: " + product.title);
    await productsRepository.changeStock(productId, -qty);
    return ordersRepository.create({ productId, title: product.title, qty, total: product.price * qty });
  },
  async cancel(id: number) {
    const order = await this.get(id);
    await productsRepository.changeStock(order.productId, order.qty);
    await ordersRepository.remove(id);
  },
};
