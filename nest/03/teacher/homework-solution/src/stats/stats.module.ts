// Статистика: читает данные двух других модулей
import { Controller, Get, Inject, Injectable, Module } from "@nestjs/common";
import { MONEY, Money } from "../common/common.module";
import { CONFIG, Config } from "../config";
import { OrdersModule, OrdersService } from "../orders/orders.module";
import { ProductsModule, ProductsService } from "../products/products.module";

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
    return { products: this.products.findAll().length, orders: orders.length, items: orders.reduce((s, o) => s + o.qty, 0) };
  }

  top() {
    const qty = new Map<number, number>();
    for (const o of this.orders.findAll()) qty.set(o.productId, (qty.get(o.productId) ?? 0) + o.qty);
    const [id, n] = [...qty.entries()].sort((a, b) => b[1] - a[1])[0];
    return this.products.findOne(id).title + " · " + n + " шт.";
  }

  revenue() {
    const sum = this.orders.findAll().reduce((s, o) => s + this.products.findOne(o.productId).price * o.qty, 0);
    return this.money(sum);
  }

  lowStock() {
    return this.products.findAll().filter((p) => p.stock < this.cfg.lowStock).map((p) => p.title);
  }
}

@Controller("stats")
export class StatsController {
  constructor(private readonly stats: StatsService) {}
  @Get() summary() { return this.stats.summary(); }
  @Get("top") top() { return this.stats.top(); }
  @Get("revenue") revenue() { return this.stats.revenue(); }
  @Get("low-stock") lowStock() { return this.stats.lowStock(); }
}

@Module({ imports: [ProductsModule, OrdersModule], controllers: [StatsController], providers: [StatsService] })
export class StatsModule {}
