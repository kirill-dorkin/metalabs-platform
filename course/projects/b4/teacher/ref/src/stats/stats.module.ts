// Статистика за сегодня — только администратору
import { Controller, Get, Injectable, Module } from "@nestjs/common";
import { Roles } from "../auth/decorators";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  async today() {
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    const today = { createdAt: { gte: from } };

    // считает база, а не JavaScript: на тысячах заказов это важно
    const [paid, byStatus, top] = await Promise.all([
      this.prisma.order.aggregate({ where: { ...today, status: { not: "canceled" } }, _count: true, _sum: { total: true } }),
      this.prisma.order.groupBy({ by: ["status"], where: today, _count: true }),
      this.prisma.orderItem.groupBy({
        by: ["title"],
        where: { order: { ...today, status: { not: "canceled" } } },
        _sum: { qty: true },
        orderBy: { _sum: { qty: "desc" } },
        take: 5,
      }),
    ]);

    const orders = paid._count;
    const revenue = paid._sum.total ?? 0;
    const counts = { new: 0, cooking: 0, ready: 0, done: 0, canceled: 0 } as Record<string, number>;
    for (const s of byStatus) counts[s.status] = s._count;
    return {
      orders,
      revenue,
      avgCheck: orders ? Math.round(revenue / orders) : 0,
      top: top.map((t) => ({ title: t.title, qty: t._sum.qty ?? 0 })),
      byStatus: counts,
    };
  }
}

@Controller("stats")
export class StatsController {
  constructor(private readonly stats: StatsService) {}
  @Roles("admin") @Get("today") today() { return this.stats.today(); }
}

@Module({ controllers: [StatsController], providers: [StatsService] })
export class StatsModule {}
