// Магазин В ПАМЯТИ — работает, но данные пропадают при перезапуске,
// а заказ из двух позиций может списать половину. Переносим на базу по ТЗ (src/TASK.ts).
import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { CreateOrderDto } from "./dto";

type Product = { id: number; title: string; price: number; stock: number };
type Item = { productId: number; qty: number; price: number; product?: Product };
type Order = { id: number; customer: string; total: number; status: string; items: Item[] };

@Injectable()
export class ShopService {
  private stock: Product[] = [
    { id: 1, title: "Чай", price: 60, stock: 40 },
    { id: 2, title: "Кофе", price: 120, stock: 5 },
    { id: 3, title: "Сок", price: 90, stock: 12 },
  ];
  private history: Order[] = [];

  async products() { return this.stock; }

  async createOrder(dto: CreateOrderDto) {
    let total = 0;
    const items: Item[] = [];
    for (const item of dto.items) {
      const product = this.stock.find((p) => p.id === item.productId);
      if (!product) throw new NotFoundException("Нет товара " + item.productId);
      if (product.stock < item.qty) throw new ConflictException("Мало на складе: " + product.title + ", есть " + product.stock);
      product.stock -= item.qty; // ⚠ первая позиция уже списана, даже если вторая упадёт
      total += product.price * item.qty;
      items.push({ productId: product.id, qty: item.qty, price: product.price });
    }
    const order = { id: this.history.length + 1, customer: dto.customer, total, status: "new", items };
    this.history.push(order);
    return order;
  }

  async orders() { return this.history.map(({ items, ...o }) => o); }

  async order(id: number) {
    const order = this.history.find((o) => o.id === id);
    if (!order) throw new NotFoundException("Нет заказа " + id);
    return { ...order, items: order.items.map((i) => ({ ...i, product: this.stock.find((p) => p.id === i.productId) })) };
  }

  async cancel(id: number) {
    const order = this.history.find((o) => o.id === id);
    if (!order) throw new NotFoundException("Нет заказа " + id);
    if (order.status !== "new") throw new ConflictException("Заказ уже " + order.status);
    for (const item of order.items) this.stock.find((p) => p.id === item.productId)!.stock += item.qty;
    order.status = "cancelled";
    const { items, ...rest } = order;
    return rest;
  }
}
