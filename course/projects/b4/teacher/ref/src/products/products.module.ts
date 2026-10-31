// Меню: смотреть — всем (сайт гостей и кабинет), стоп-лист — только сотрудникам
import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch } from "@nestjs/common";
import { IsBoolean } from "class-validator";
// ═══ ЭТАП 3 · ВХОД
import { Public } from "../auth/decorators";
// ═══ /3
import { PrismaService } from "../prisma/prisma.service";

export class AvailableDto {
  @IsBoolean({ message: "available: true или false" }) available: boolean;
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  list() { return this.prisma.product.findMany({ orderBy: { id: "asc" } }); }

  async setAvailable(id: number, available: boolean) {
    const found = await this.prisma.product.findUnique({ where: { id } });
    if (!found) throw new NotFoundException(`Позиция ${id} не найдена`);
    return this.prisma.product.update({ where: { id }, data: { available } });
  }
}

@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}
  // ═══ ЭТАП 3 · ВХОД
  @Public()
  // ═══ /3
  @Get() list() { return this.products.list(); }
  @Patch(":id") setAvailable(@Param("id", ParseIntPipe) id: number, @Body() dto: AvailableDto) { return this.products.setAvailable(id, dto.available); }
}

@Module({ controllers: [ProductsController], providers: [ProductsService] })
export class ProductsModule {}
