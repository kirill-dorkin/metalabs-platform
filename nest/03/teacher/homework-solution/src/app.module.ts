import { Controller, Get, Inject, Module } from "@nestjs/common";
import { CommonModule } from "./common/common.module";
import { CONFIG, Config } from "./config";
import { OrdersModule } from "./orders/orders.module";
import { ProductsModule } from "./products/products.module";
import { StatsModule } from "./stats/stats.module";

@Controller()
export class AppController {
  constructor(@Inject(CONFIG) private readonly cfg: Config) {}
  @Get() info() { return "Отчёт магазина «" + this.cfg.shop + "» · валюта " + this.cfg.currency; }
}

@Module({ imports: [CommonModule, ProductsModule, OrdersModule, StatsModule], controllers: [AppController] })
export class AppModule {}
