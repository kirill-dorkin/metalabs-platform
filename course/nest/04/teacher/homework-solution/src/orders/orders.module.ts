import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CreateOrderDto, Delivery } from "./dto/create-order.dto";
import { OrdersQueryDto } from "./dto/orders-query.dto";
import { Status, UpdateStatusDto } from "./dto/update-status.dto";

type Order = { id: number; customer: string; delivery: Delivery; positions: number; total: number; status: Status };

@Injectable()
export class OrdersService {
  private prices: Record<number, number> = { 1: 60, 2: 120, 3: 300 };
  private orders: Order[] = [];

  create(dto: CreateOrderDto) {
    let total = 0;
    for (const item of dto.items) {
      const price = this.prices[item.productId];
      if (!price) throw new NotFoundException("Нет товара " + item.productId);
      total += price * item.qty;
    }
    const order = { id: this.orders.length + 1, customer: dto.customer, delivery: dto.delivery, positions: dto.items.length, total, status: Status.New };
    this.orders.push(order);
    return order;
  }

  setStatus(id: number, dto: UpdateStatusDto) {
    const order = this.orders.find((o) => o.id === id);
    if (!order) throw new NotFoundException("Нет заказа " + id);
    order.status = dto.status;
    return order;
  }

  findAll(q: OrdersQueryDto) {
    return this.orders.filter((o) => (!q.status || o.status === q.status) && (q.minTotal === undefined || o.total >= q.minTotal));
  }
}

@ApiTags("orders")
@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Get() findAll(@Query() q: OrdersQueryDto) { return this.orders.findAll(q); }
  @Post() create(@Body() dto: CreateOrderDto) { return this.orders.create(dto); }
  @Patch(":id/status") setStatus(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateStatusDto) { return this.orders.setStatus(id, dto); }
}

@Module({ controllers: [OrdersController], providers: [OrdersService] })
export class OrdersModule {}
