import { Controller, Get, Module } from "@nestjs/common";
import { CommonModule } from "./common/common.module";
import { OrdersModule } from "./orders/orders.module";
import { ProductsModule } from "./products/products.module";
import { StatsModule } from "./stats/stats.module";

@Controller()
export class AppController {
  @Get() info() { return "Магазин"; }
}

@Module({ imports: [CommonModule, ProductsModule, OrdersModule, StatsModule], controllers: [AppController] })
export class AppModule {}
