// Товары по своему адресу: пишем по ТЗ (src/TASK.ts)
import { Controller, Delete, Get, HttpCode, Param, ParseBoolPipe, ParseIntPipe, Query } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

@Controller("products")
export class ProductsController {
  constructor(private readonly catalog: CatalogService) {}
}
