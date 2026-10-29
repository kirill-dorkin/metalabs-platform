// Магазин с корзиной — заготовка: DTO и пути готовы, сервис пишем по ТЗ (src/TASK.ts).
import { Body, Controller, Get, Headers, Injectable, Module, NotImplementedException, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { IsIn, IsInt, IsOptional, IsString, Min } from "class-validator";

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

@Injectable()
export class ShopService {
  // пишем по ТЗ (src/TASK.ts)
  async products(): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async cart(user: string): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async addToCart(user: string, dto: AddToCartDto): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async checkout(user: string, dto: CheckoutDto): Promise<unknown> { throw new NotImplementedException("Шаг 3"); }
  async setStatus(id: number, status: string): Promise<unknown> { throw new NotImplementedException("Шаг 5"); }
  async orders(user: string): Promise<unknown> { throw new NotImplementedException("Шаг 5"); }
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
