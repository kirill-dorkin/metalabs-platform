// Магазин на базе: тот же API, что был в памяти, + транзакции
import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateOrderDto } from "./dto";

@Injectable()
export class ShopService {
  constructor(private readonly prisma: PrismaService) {}

  products() {
    return this.prisma.product.findMany({ orderBy: { id: "asc" } });
  }

  // Всё или ничего: если хоть одной позиции не хватает — откатываем весь заказ
  createOrder(dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      let total = 0;
      const items: { productId: number; qty: number; price: number }[] = [];
      for (const item of dto.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product) throw new NotFoundException("Нет товара " + item.productId);
        // списать, только если хватает: условие прямо в запросе — второй покупатель не уведёт в минус
        const { count } = await tx.product.updateMany({
          where: { id: product.id, stock: { gte: item.qty } },
          data: { stock: { decrement: item.qty } },
        });
        if (count === 0) {
          const fresh = await tx.product.findUniqueOrThrow({ where: { id: product.id } });
          throw new ConflictException("Мало на складе: " + product.title + ", есть " + fresh.stock);
        }
        total += product.price * item.qty;
        items.push({ productId: product.id, qty: item.qty, price: product.price });
      }
      // заказ и позиции — одним запросом (вложенная запись)
      return tx.order.create({ data: { customer: dto.customer, total, items: { create: items } }, include: { items: true } });
    });
  }

  orders() {
    return this.prisma.order.findMany({ orderBy: { id: "asc" } });
  }

  async order(id: number) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: { items: { include: { product: true } } } });
    if (!order) throw new NotFoundException("Нет заказа " + id);
    return order;
  }

  // Отмена: вернуть товары на склад и сменить статус — тоже атомарно
  cancel(id: number) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!order) throw new NotFoundException("Нет заказа " + id);
      if (order.status !== "new") throw new ConflictException("Заказ уже " + order.status);
      for (const item of order.items) {
        await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.qty } } });
      }
      return tx.order.update({ where: { id }, data: { status: "cancelled" } });
    });
  }
}
