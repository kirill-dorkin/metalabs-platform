// Заказы: создать — гость (без входа), смотреть и двигать — сотрудники
import { BadRequestException, Body, ConflictException, Controller, Injectable, Module, Post } from "@nestjs/common";
// ═══ ЭТАП 3 · ВХОД
import { Public } from "../auth/decorators";
import { PrismaService } from "../prisma/prisma.service";
import { CreateOrderDto } from "./orders.dto";

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  // Всё или ничего: проверяем меню, считаем сумму, берём номер и пишем заказ в одной транзакции
  create(dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      // одна позиция дважды → складываем количество
      const qty = new Map<number, number>();
      for (const i of dto.items) qty.set(i.productId, (qty.get(i.productId) ?? 0) + i.qty);

      const products = await tx.product.findMany({ where: { id: { in: [...qty.keys()] } } });
      const lines = [...qty].map(([productId, n]) => {
        const p = products.find((x) => x.id === productId);
        if (!p) throw new BadRequestException(`Позиции ${productId} нет в меню`);
        if (!p.available) throw new ConflictException(`«${p.title}» закончился — уберите из корзины`);
        return { productId, title: p.title, qty: n, price: p.price };
      });
      const total = lines.reduce((s, l) => s + l.qty * l.price, 0);

      const last = await tx.order.findFirst({ orderBy: { number: "desc" }, select: { number: true } });
      const order = await tx.order.create({
        data: {
          number: (last?.number ?? 2500) + 1,
          name: dto.customer.name,
          phone: dto.customer.phone,
          delivery: dto.delivery,
          address: dto.delivery === "delivery" ? dto.address : null,
          comment: dto.comment ?? "",
          total,
          items: { create: lines },
        },
      });
      return { id: order.id, number: order.number, total: order.total };
    });
  }
}

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  // ═══ ЭТАП 3 · ВХОД
  @Public()
  @Post() create(@Body() dto: CreateOrderDto) { return this.orders.create(dto); }
}

@Module({ controllers: [OrdersController], providers: [OrdersService] })
export class OrdersModule {}
