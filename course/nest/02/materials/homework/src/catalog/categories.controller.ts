// Категории — пишем по ТЗ (src/TASK.ts)
import { Controller } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

@Controller("categories")
export class CategoriesController {
  constructor(private readonly catalog: CatalogService) {}
}
