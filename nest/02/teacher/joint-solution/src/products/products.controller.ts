// Контроллер склада: только пути, параметры и коды ответа
import {
  Body, Controller, DefaultValuePipe, Delete, Get, HttpCode, Param, ParseBoolPipe,
  ParseEnumPipe, ParseIntPipe, Patch, Post, Put, Query,
} from "@nestjs/common";
import { Product, ProductsService, Sort } from "./products.service";

@Controller("products")
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(3), ParseIntPipe) limit: number,
    @Query("sort", new DefaultValuePipe(Sort.Id), new ParseEnumPipe(Sort)) sort: Sort,
    @Query("category") category?: string,
    @Query("inStock", new ParseBoolPipe({ optional: true })) inStock?: boolean,
  ) {
    return this.productsService.findAll({ page, limit, sort, category, inStock });
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Post()
  create(@Body() body: Partial<Product>) {
    return this.productsService.create(body);
  }

  @Put(":id")
  replace(@Param("id", ParseIntPipe) id: number, @Body() body: Partial<Product>) {
    return this.productsService.replace(id, body);
  }

  @Patch(":id")
  update(@Param("id", ParseIntPipe) id: number, @Body() body: Partial<Product>) {
    return this.productsService.update(id, body);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseIntPipe) id: number) {
    this.productsService.remove(id);
  }
}
