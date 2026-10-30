// Товар по своему адресу: удаление
import { Controller, Delete, HttpCode, Param, ParseIntPipe } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

@Controller("products")
export class ProductsController {
  constructor(private readonly catalog: CatalogService) {}

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseIntPipe) id: number) {
    this.catalog.removeProduct(id);
  }
}
