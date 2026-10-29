// Модуль склада — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Body, Controller, Get, Module, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { ProductsService } from "./products.service";

@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get() findAll() { return this.products.findAll({ page: 1, limit: 3 }); }
  @Get(":id") findOne(@Param("id", ParseIntPipe) id: number) { return this.products.findOne(id); }
  @Post() create(@Body() body: any) { return this.products.create(body); }
  @Patch(":id") update(@Param("id", ParseIntPipe) id: number, @Body() body: any) { return this.products.update(id, body); }
}

@Module({ controllers: [ProductsController], providers: [ProductsService] })
export class ProductsModule {}
