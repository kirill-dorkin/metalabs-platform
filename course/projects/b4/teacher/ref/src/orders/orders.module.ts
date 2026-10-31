// Заказы: создать — гость (без входа), смотреть и двигать — сотрудники
// ═══ ДО 4
import { BadRequestException, Body, ConflictException, Controller, Injectable, Module, Post } from "@nestjs/common";
// ═══ /ДО 4
// ═══ ЭТАП 4 · ДОСКА
import { BadRequestException, Body, ConflictException, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { Prisma } from "@prisma/client";
// ═══ /4
// ═══ ЭТАП 3 · ВХОД
import { Public } from "../auth/decorators";
// ═══ /3
import { PrismaService } from "../prisma/prisma.service";
import { CreateOrderDto } from "./orders.dto";
// ═══ ЭТАП 4 · ДОСКА
import { OrderStatus, StatusDto } from "./orders.dto";

// Куда можно перевести заказ из каждого статуса
const MOVES: Record<OrderStatus, OrderStatus[]> = {
  new: ["cooking", "canceled"],
  cooking: ["ready", "canceled"],
  ready: ["done"],
  done: [],
  canceled: [],
};

const WITH_ITEMS = { items: { orderBy: { id: "asc" } } } satisfies Prisma.OrderInclude;
type OrderRow = Prisma.OrderGetPayload<{ include: typeof WITH_ITEMS }>;

// Строка базы → объект контракта (как ждёт кабинет: src/api/types.ts)
const toOrder = (o: OrderRow) => ({
  id: o.id,
  number: o.number,
  customer: { name: o.name, phone: o.phone },
  delivery: o.delivery,
  address: o.address,
  comment: o.comment,
  items: o.items.map((i) => ({ productId: i.productId, title: i.title, qty: i.qty, price: i.price })),
  total: o.total,
  status: o.status,
  createdAt: o.createdAt,
});

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
// ═══ /4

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
  // ═══ ЭТАП 4 · ДОСКА

  // Сегодняшние заказы и все незакрытые (вчерашний «готовится» не должен потеряться)
  async list() {
    const rows = await this.prisma.order.findMany({
      where: { OR: [{ createdAt: { gte: startOfToday() } }, { status: { in: ["new", "cooking", "ready"] } }] },
      include: WITH_ITEMS,
      orderBy: { createdAt: "asc" },
    });
    return rows.map(toOrder);
  }

  async get(id: number) {
    const o = await this.prisma.order.findUnique({ where: { id }, include: WITH_ITEMS });
    if (!o) throw new NotFoundException(`Заказ ${id} не найден`);
    return toOrder(o);
  }

  // Двое бариста жмут одновременно: обновляем только если статус всё ещё прежний (условие в WHERE)
  async setStatus(id: number, status: OrderStatus) {
    const order = await this.get(id);
    if (!MOVES[order.status as OrderStatus].includes(status)) throw new ConflictException("Заказ уже в другом статусе — обновите доску");
    const { count } = await this.prisma.order.updateMany({ where: { id, status: order.status }, data: { status } });
    if (count === 0) throw new ConflictException("Заказ уже в другом статусе — обновите доску");
    return this.get(id);
  }
  // ═══ /4
}

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  // ═══ ЭТАП 3 · ВХОД
  @Public()
  // ═══ /3
  @Post() create(@Body() dto: CreateOrderDto) { return this.orders.create(dto); }
  // ═══ ЭТАП 4 · ДОСКА
  @Get() list() { return this.orders.list(); }
  @Get(":id") get(@Param("id", ParseIntPipe) id: number) { return this.orders.get(id); }
  @Patch(":id/status") setStatus(@Param("id", ParseIntPipe) id: number, @Body() dto: StatusDto) { return this.orders.setStatus(id, dto.status); }
  // ═══ /4
}

@Module({ controllers: [OrdersController], providers: [OrdersService] })
export class OrdersModule {}
