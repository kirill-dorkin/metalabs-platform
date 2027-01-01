// Товары по своему адресу
import { Controller, Delete, Get, HttpCode, Param, ParseBoolPipe, ParseIntPipe, Query } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

@Controller("products")
export class ProductsController {
  constructor(private readonly catalog: CatalogService) {}

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseIntPipe) id: number) {
    this.catalog.removeProduct(id);
  }

  // БОНУС
  @Get()
  findAll(@Query("cheap", new ParseBoolPipe({ optional: true })) cheap?: boolean) {
    return this.catalog.findProducts(cheap);
  }
}
