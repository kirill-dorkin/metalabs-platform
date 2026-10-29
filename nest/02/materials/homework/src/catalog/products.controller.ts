// Товары по своему адресу — пишем по ТЗ (src/TASK.ts)
import { Controller } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

@Controller("products")
export class ProductsController {
  constructor(private readonly catalog: CatalogService) {}
}
