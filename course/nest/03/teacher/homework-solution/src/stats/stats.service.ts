// Статистика: читает данные двух других модулей
import { Inject, Injectable } from "@nestjs/common";
import { CONFIG, Config, MONEY, Money } from "../config";
import { OrdersService } from "../orders/orders.module";
import { ProductsService } from "../products/products.module";

@Injectable()
export class StatsService {
  constructor(
    private readonly products: ProductsService,
    private readonly orders: OrdersService,
    @Inject(CONFIG) private readonly cfg: Config,
    @Inject(MONEY) private readonly money: Money,
  ) {}

  summary() {
    const orders = this.orders.findAll();
    const items = orders.reduce((sum, o) => sum + o.qty, 0);
    return { products: this.products.findAll().length, orders: orders.length, items };
  }

  lowStock() {
    return this.products.findAll().filter((p) => p.stock < this.cfg.minStock).map((p) => p.title);
  }

  revenue() {
    const sum = this.orders.findAll().reduce((s, o) => s + this.products.findOne(o.productId).price * o.qty, 0);
    return this.money(sum);
  }

  unsold() {
    const orders = this.orders.findAll();
    return this.products.findAll().filter((p) => !orders.some((o) => o.productId === p.id)).map((p) => p.title);
  }

  // БОНУС
  top() {
    const orders = this.orders.findAll();
    const sold = this.products.findAll().map((p) => ({
      title: p.title,
      qty: orders.filter((o) => o.productId === p.id).reduce((sum, o) => sum + o.qty, 0),
    }));
    const best = sold.reduce((a, b) => (b.qty > a.qty ? b : a));
    return best.title + " · " + best.qty + " шт.";
  }
}
