import { Body, ConflictException, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
/* бонус */ import { ApiTags } from "@nestjs/swagger";
import { CreateOrderDto } from "./dto/create-order.dto";
import { OrdersQueryDto } from "./dto/orders-query.dto";
import { UpdateOrderDto } from "./dto/update-order.dto";
import { Status, UpdateStatusDto } from "./dto/update-status.dto";

type Order = { id: number; customer: string; phone: string; delivery: string; address?: string; positions: number; total: number; status: Status };

@Injectable()
export class OrdersService {
  private prices: Record<number, number> = { 1: 60, 2: 120, 3: 300 };
  private orders: Order[] = [
    { id: 1, customer: "Тимур", phone: "+996700111222", delivery: "pickup", positions: 2, total: 240, status: Status.New },
  ];

  create(dto: CreateOrderDto) {
    let total = 0;
    for (const item of dto.items) {
      const price = this.prices[item.productId];
      if (!price) throw new NotFoundException("Нет товара " + item.productId);
      total += price * item.qty;
    }
    const order: Order = {
      id: this.orders.length + 1, customer: dto.customer, phone: dto.phone, delivery: dto.delivery,
      address: dto.address,
      positions: dto.items.length, total, status: Status.New,
    };
    this.orders.push(order);
    return order;
  }

  setStatus(id: number, dto: UpdateStatusDto) {
    const order = this.findOne(id);
    order.status = dto.status;
    return order;
  }

  findOne(id: number) {
    const order = this.orders.find((o) => o.id === id);
    if (!order) throw new NotFoundException("Нет заказа " + id);
    return order;
  }

  update(id: number, dto: UpdateOrderDto) {
    const order = this.findOne(id);
    if (order.status === Status.Shipped) throw new ConflictException("Заказ уже отправлен");
    return Object.assign(order, dto);
  }

  findAll(q: OrdersQueryDto) {
    return this.orders
      .filter((o) => q.status === undefined || o.status === q.status)
      .filter((o) => q.minTotal === undefined || o.total >= q.minTotal);
  }
}

/* бонус */ @ApiTags("orders")
@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Get() findAll(@Query() q: OrdersQueryDto) { return this.orders.findAll(q); }
  @Post() create(@Body() dto: CreateOrderDto) { return this.orders.create(dto); }
  @Patch(":id/status") setStatus(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateStatusDto) { return this.orders.setStatus(id, dto); }
  @Patch(":id") update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateOrderDto) { return this.orders.update(id, dto); }
}

@Module({ controllers: [OrdersController], providers: [OrdersService] })
export class OrdersModule {}
