// Корневой модуль — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, Get, Module } from "@nestjs/common";
import { OrdersModule } from "./orders/orders.module";
import { ProductsModule } from "./products/products.module";

@Controller()
export class AppController {
  @Get()
  info() {
    return "Магазин";
  }
}

@Module({
  imports: [ProductsModule, OrdersModule],
  controllers: [AppController],
})
export class AppModule {}
