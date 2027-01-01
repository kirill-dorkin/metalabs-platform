// Категории и вложенный маршрут /categories/:id/products
import {
  Body, Controller, DefaultValuePipe, Delete, Get, HttpCode, Param, ParseEnumPipe,
  ParseIntPipe, Patch, Post, Put, Query,
} from "@nestjs/common";
import { CatalogService, Category, Product, Sort } from "./catalog.service";

@Controller("categories")
export class CategoriesController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  findAll(
    @Query("sort", new DefaultValuePipe(Sort.Id), new ParseEnumPipe(Sort))
    sort: Sort,
  ) {
    return this.catalog.findCategories(sort);
  }

  // бонус по желанию: маршрут-слово стоит выше :id
  @Get("stats")
  stats() {
    return this.catalog.stats();
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.catalog.findCategory(id);
  }

  @Post()
  create(@Body() body: Partial<Category>) {
    return this.catalog.createCategory(body);
  }

  @Put(":id")
  replace(@Param("id", ParseIntPipe) id: number, @Body() body: Partial<Category>) {
    return this.catalog.replaceCategory(id, body);
  }

  @Patch(":id")
  update(@Param("id", ParseIntPipe) id: number, @Body() body: Partial<Category>) {
    return this.catalog.updateCategory(id, body);
  }

  @Get(":id/products")
  products(
    @Param("id", ParseIntPipe) id: number,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(2), ParseIntPipe) limit: number,
  ) {
    return this.catalog.productsOf(id, page, limit);
  }

  @Post(":id/products")
  addProduct(@Param("id", ParseIntPipe) id: number, @Body() body: Partial<Product>) {
    return this.catalog.addProduct(id, body);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseIntPipe) id: number) {
    this.catalog.removeCategory(id);
  }
}
