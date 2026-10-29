import { Body, Controller, Get, Module, Post } from "@nestjs/common";
import { ProductsModule } from "../products/products.module";
import { OrdersService } from "./orders.service";
import { PRICING, SalePricing } from "./pricing";

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Get() findAll() { return this.orders.findAll(); }
  @Post() create(@Body() body: { productId: number; qty: number }) { return this.orders.create(body.productId, body.qty); }
}

@Module({
  imports: [ProductsModule], // берём ProductsService у модуля склада
  controllers: [OrdersController],
  providers: [OrdersService, { provide: PRICING, useClass: SalePricing }],
})
export class OrdersModule {}
