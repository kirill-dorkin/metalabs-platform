import { Body, Controller, Delete, Get, HttpCode, Module, Param, ParseArrayPipe, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { CatalogService } from "./catalog.service";
import { CreateProductDto, ListQueryDto, UpdateProductDto } from "./dto/product.dto";

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}
  @Get("categories") categories() { return this.catalog.categories(); }
  @Get("products") products(@Query() q: ListQueryDto) { return this.catalog.products(q); }
  @Get("products/:id") product(@Param("id", ParseIntPipe) id: number) { return this.catalog.product(id); }
  @Post("products") create(@Body() dto: CreateProductDto) { return this.catalog.create(dto); }
  @Post("products/bulk") createMany(@Body(new ParseArrayPipe({ items: CreateProductDto })) list: CreateProductDto[]) { return this.catalog.createMany(list); }
  @Patch("products/:id") update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateProductDto) { return this.catalog.update(id, dto); }
  @Delete("products/:id") @HttpCode(204) remove(@Param("id", ParseIntPipe) id: number) { return this.catalog.remove(id); }
}

@Module({ controllers: [CatalogController], providers: [CatalogService] })
export class CatalogModule {}
