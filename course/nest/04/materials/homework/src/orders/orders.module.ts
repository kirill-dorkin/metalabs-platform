// Заказы — логика готова, проверок НЕТ. Пишем DTO по ТЗ (src/TASK.ts).
import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";

type Order = { id: number; customer: string; delivery: string; positions: number; total: number; status: string };

@Injectable()
export class OrdersService {
  private prices: Record<number, number> = { 1: 60, 2: 120, 3: 300 };
  private orders: Order[] = [];

  create(dto: any) {
    let total = 0;
    for (const item of dto.items) {
      const price = this.prices[item.productId];
      if (!price) throw new NotFoundException("Нет товара " + item.productId);
      total += price * item.qty;
    }
    const order = { id: this.orders.length + 1, customer: dto.customer, delivery: dto.delivery, positions: dto.items.length, total, status: "new" };
    this.orders.push(order);
    return order;
  }

  setStatus(id: number, dto: any) {
    const order = this.orders.find((o) => o.id === id);
    if (!order) throw new NotFoundException("Нет заказа " + id);
    order.status = dto.status;
    return order;
  }

  findAll(q: any) {
    return this.orders.filter((o) => (!q.status || o.status === q.status) && (q.minTotal === undefined || o.total >= q.minTotal));
  }
}

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Get() findAll(@Query() q: any) { return this.orders.findAll(q); }
  @Post() create(@Body() dto: any) { return this.orders.create(dto); }
  @Patch(":id/status") setStatus(@Param("id", ParseIntPipe) id: number, @Body() dto: any) { return this.orders.setStatus(id, dto); }
}

@Module({ controllers: [OrdersController], providers: [OrdersService] })
export class OrdersModule {}
