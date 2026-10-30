import { Body, Controller, Get, Module, Param, ParseIntPipe, Post } from "@nestjs/common";
import { CreateOrderDto } from "./dto";
import { ShopService } from "./shop.service";

@Controller()
export class ShopController {
  constructor(private readonly shop: ShopService) {}
  @Get("products") products() { return this.shop.products(); }
  @Get("orders") orders() { return this.shop.orders(); }
  @Get("orders/:id") order(@Param("id", ParseIntPipe) id: number) { return this.shop.order(id); }
  @Post("orders") create(@Body() dto: CreateOrderDto) { return this.shop.createOrder(dto); }
  @Post("orders/:id/cancel") cancel(@Param("id", ParseIntPipe) id: number) { return this.shop.cancel(id); }
}

@Module({ controllers: [ShopController], providers: [ShopService] })
export class ShopModule {}
