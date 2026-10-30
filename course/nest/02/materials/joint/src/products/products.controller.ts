// Контроллер склада — заготовка с урока 1. Дорабатываем по ТЗ (src/TASK.ts).
import { Body, Controller, Get, Param, ParseIntPipe, Post } from "@nestjs/common";
import { Product, ProductsService } from "./products.service";

@Controller("products")
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll() {
    return this.productsService.findAll();
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Post()
  create(@Body() body: Partial<Product>) {
    return this.productsService.create(body);
  }
}
