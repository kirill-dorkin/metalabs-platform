import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { CourierGuard } from "./courier.guard";
import { CreateOrderDto, StatusDto } from "./orders.dto";
import { OrdersService } from "./orders.service";

@Controller()
export class OrdersController {
  constructor(private orders: OrdersService) {}

  @Get("menu")
  menu() {
    return this.orders.getMenu();
  }

  @Post("orders")
  create(@Body() dto: CreateOrderDto) {
    return this.orders.create(dto);
  }

  @Get("orders/:id")
  find(@Param("id", ParseIntPipe) id: number) {
    return this.orders.find(id);
  }

  @Patch("orders/:id/status")
  @UseGuards(CourierGuard)
  setStatus(@Param("id", ParseIntPipe) id: number, @Body() dto: StatusDto) {
    return this.orders.setStatus(id, dto.status);
  }

  @Delete("orders/:id")
  cancel(@Param("id", ParseIntPipe) id: number) {
    return this.orders.cancel(id);
  }
}
