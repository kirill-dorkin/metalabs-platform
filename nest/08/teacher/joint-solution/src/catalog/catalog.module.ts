import { Body, Controller, Get, Module, Param, ParseIntPipe, Post, Query } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}
  @Get("categories") categories() { return this.catalog.categories(); }
  @Post("categories") createCategory(@Body() body: { name: string; slug: string }) { return this.catalog.createCategory(body); }
  @Get("products") products(@Query("categoryId") categoryId?: string) { return this.catalog.products(categoryId ? Number(categoryId) : undefined); }
  @Get("products/:id") product(@Param("id", ParseIntPipe) id: number) { return this.catalog.product(id); }
  @Post("products") createProduct(@Body() body: { title: string; price: number; categoryId: number }) { return this.catalog.createProduct(body); }
}

@Module({ controllers: [CatalogController], providers: [CatalogService] })
export class CatalogModule {}
