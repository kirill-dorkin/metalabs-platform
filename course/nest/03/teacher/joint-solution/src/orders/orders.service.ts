// Заказы: берут товар со склада через ProductsService
import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { LoggerService } from "../common/logger.service";
import { APP_CONFIG, AppConfig } from "../config";
import { ProductsService } from "../products/products.service";
import { PRICING, Pricing } from "./pricing";

export type Order = { id: number; title: string; qty: number; total: number };

@Injectable()
export class OrdersService {
  private orders: Order[] = [];

  constructor(
    private readonly products: ProductsService,
    private readonly logger: LoggerService,
    @Inject(APP_CONFIG) private readonly cfg: AppConfig,
    @Inject(PRICING) private readonly pricing: Pricing,
  ) {}

  findAll() { return this.orders; }

  create(productId: number, qty: number) {
    if (!qty || qty < 1 || qty > this.cfg.maxQty) throw new BadRequestException("Не больше " + this.cfg.maxQty + " шт. в заказе");
    const product = this.products.take(productId, qty);
    const order = { id: this.orders.length + 1, title: product.title, qty, total: this.pricing.total(product.price, qty) };
    this.orders.push(order);
    this.logger.log("заказ #" + order.id);
    return order;
  }
}
