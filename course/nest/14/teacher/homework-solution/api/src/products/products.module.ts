// Товары: страницы ?page=&q=, добавить, удалить — API готов
import { Body, Controller, DefaultValuePipe, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post, Query } from "@nestjs/common";
import { IsInt, IsString, Length, Min } from "class-validator";
import { PrismaService } from "../prisma.service";

export const LIMIT = 5;

export class ProductDto {
  @IsString() @Length(2, 60, { message: "$property: от 2 до 60 символов" }) name: string;
  @IsInt({ message: "$property: целое число" }) @Min(1, { message: "$property: не меньше 1" }) price: number;
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  // ответ страницы: { items, total, page, pages }
  async page(page: number, q?: string) {
    const where = q ? { name: { contains: q } } : {};
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({ where, orderBy: { id: "asc" }, skip: (page - 1) * LIMIT, take: LIMIT }),
      this.prisma.product.count({ where }),
    ]);
    return { items, total, page, pages: Math.max(1, Math.ceil(total / LIMIT)) };
  }

  create(dto: ProductDto) { return this.prisma.product.create({ data: dto }); }

  async remove(id: number) {
    if (!(await this.prisma.product.findUnique({ where: { id } }))) throw new NotFoundException("Нет товара " + id);
    await this.prisma.product.delete({ where: { id } });
  }
}

@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get() page(@Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number, @Query("q") q?: string) { return this.products.page(Math.max(1, page), q?.trim() || undefined); }
  @Post() create(@Body() dto: ProductDto) { return this.products.create(dto); }
  @Delete(":id") @HttpCode(204) remove(@Param("id", ParseIntPipe) id: number) { return this.products.remove(id); }
}

@Module({ controllers: [ProductsController], providers: [ProductsService] })
export class ProductsModule {}
