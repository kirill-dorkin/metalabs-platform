// Каталог с урока 8 — дорабатываем по ТЗ (src/TASK.ts).
import { Body, Controller, Get, Module, Param, ParseIntPipe, Post } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}
  @Get("categories") categories() { return this.catalog.categories(); }
  @Get("products") products() { return this.catalog.products(); }
  @Get("products/:id") product(@Param("id", ParseIntPipe) id: number) { return this.catalog.product(id); }
  @Post("products") create(@Body() body: any) { return this.catalog.create(body); }
}

@Module({ controllers: [CatalogController], providers: [CatalogService] })
export class CatalogModule {}
