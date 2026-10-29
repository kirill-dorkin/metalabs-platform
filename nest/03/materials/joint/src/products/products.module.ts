// Модуль склада — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, Get, Module, Param, ParseIntPipe } from "@nestjs/common";
import { ProductsService } from "./products.service";

@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get() findAll() { return this.products.findAll(); }
  @Get(":id") findOne(@Param("id", ParseIntPipe) id: number) { return this.products.findOne(id); }
}

@Module({
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
