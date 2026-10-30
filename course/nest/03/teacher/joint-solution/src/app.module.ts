import { Controller, Get, Inject, Module } from "@nestjs/common";
import { CommonModule } from "./common/common.module";
import { APP_CONFIG, AppConfig } from "./config";
import { OrdersModule } from "./orders/orders.module";
import { ProductsModule } from "./products/products.module";

@Controller()
export class AppController {
  constructor(@Inject(APP_CONFIG) private readonly cfg: AppConfig) {}

  @Get()
  info() {
    return "Магазин «" + this.cfg.shop + "» · валюта " + this.cfg.currency;
  }
}

@Module({
  imports: [CommonModule, ProductsModule, OrdersModule],
  controllers: [AppController],
})
export class AppModule {}
