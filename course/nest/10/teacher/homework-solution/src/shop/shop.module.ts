import {
  BadRequestException, Body, ConflictException, Controller, Get, Headers, Injectable, Module, NotFoundException,
  Param, ParseIntPipe, Patch, Post,
} from "@nestjs/common";
import { IsIn, IsInt, IsOptional, IsString, Min } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

export class AddToCartDto {
  @IsInt() @Min(1) productId: number;
  @IsInt() @Min(1) qty: number;
}
export class CheckoutDto {
  @IsOptional() @IsString() promo?: string;
}
export class StatusDto {
  @IsIn(["new", "paid", "shipped", "cancelled"]) status: string;
}

// какие переходы статуса разрешены
const NEXT: Record<string, string[]> = { new: ["paid", "cancelled"], paid: ["shipped"], shipped: [], cancelled: [] };

@Injectable()
export class ShopService {
  constructor(private readonly prisma: PrismaService) {}

  products() { return this.prisma.product.findMany({ orderBy: { id: "asc" } }); }

  async cart(user: string) {
    const items = await this.prisma.cartItem.findMany({ where: { user }, include: { product: true }, orderBy: { id: "asc" } });
    return { items: items.length, total: items.reduce((s, i) => s + i.product.price * i.qty, 0) };
  }

  async addToCart(user: string, dto: AddToCartDto) {
    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product) throw new NotFoundException("Нет товара " + dto.productId);
    await this.prisma.cartItem.upsert({
      where: { user_productId: { user, productId: dto.productId } },
      update: { qty: { increment: dto.qty } },
      create: { user, productId: dto.productId, qty: dto.qty },
    });
    return this.cart(user);
  }

  // Оформление: склад, промокод, заказ и очистка корзины — одной транзакцией
  checkout(user: string, dto: CheckoutDto) {
    return this.prisma.$transaction(async (tx) => {
      const cart = await tx.cartItem.findMany({ where: { user }, include: { product: true }, orderBy: { id: "asc" } });
      if (!cart.length) throw new BadRequestException("Корзина пуста");
      let total = 0;
      for (const item of cart) {
        const { count } = await tx.product.updateMany({ where: { id: item.productId, stock: { gte: item.qty } }, data: { stock: { decrement: item.qty } } });
        if (count === 0) throw new ConflictException("Мало на складе: " + item.product.title + ", есть " + item.product.stock);
        total += item.product.price * item.qty;
      }
      let discount = 0;
      if (dto.promo) {
        const promo = await tx.promo.findUnique({ where: { code: dto.promo } });
        const used = promo ? await tx.promo.updateMany({ where: { id: promo.id, usesLeft: { gte: 1 } }, data: { usesLeft: { decrement: 1 } } }) : { count: 0 };
        if (!promo || used.count === 0) throw new BadRequestException("Промокод не действует");
        discount = Math.round((total * promo.percent) / 100);
      }
      const order = await tx.order.create({
        data: { user, total: total - discount, discount, items: { create: cart.map((i) => ({ productId: i.productId, qty: i.qty, price: i.product.price })) } },
      });
      await tx.cartItem.deleteMany({ where: { user } });
      return order;
    });
  }

  async setStatus(id: number, status: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!order) throw new NotFoundException("Нет заказа " + id);
      if (!NEXT[order.status].includes(status)) throw new ConflictException("Нельзя: " + order.status + " → " + status);
      if (status === "cancelled") {
        for (const i of order.items) await tx.product.update({ where: { id: i.productId }, data: { stock: { increment: i.qty } } });
      }
      return tx.order.update({ where: { id }, data: { status } });
    });
  }

  orders(user: string) { return this.prisma.order.findMany({ where: { user }, orderBy: { id: "asc" } }); }
}

@Controller()
export class ShopController {
  constructor(private readonly shop: ShopService) {}
  @Get("products") products() { return this.shop.products(); }
  @Get("cart") cart(@Headers("x-user") user: string) { return this.shop.cart(user); }
  @Post("cart") add(@Headers("x-user") user: string, @Body() dto: AddToCartDto) { return this.shop.addToCart(user, dto); }
  @Post("checkout") checkout(@Headers("x-user") user: string, @Body() dto: CheckoutDto) { return this.shop.checkout(user, dto); }
  @Get("orders") orders(@Headers("x-user") user: string) { return this.shop.orders(user); }
  @Patch("orders/:id/status") status(@Param("id", ParseIntPipe) id: number, @Body() dto: StatusDto) { return this.shop.setStatus(id, dto.status); }
}

@Module({ controllers: [ShopController], providers: [ShopService] })
export class ShopModule {}
