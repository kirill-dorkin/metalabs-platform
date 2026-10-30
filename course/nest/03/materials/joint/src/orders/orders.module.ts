// Модуль заказов — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Body, Controller, Get, Module, Post } from "@nestjs/common";
import { OrdersService } from "./orders.service";

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Get() findAll() { return this.orders.findAll(); }
  @Post() create(@Body() body: { productId: number; qty: number }) { return this.orders.create(body.productId, body.qty); }
}

@Module({
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
