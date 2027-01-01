// Категории: список, одна и создание готовы, остальное пишем по ТЗ (src/TASK.ts)
import {
  Body, Controller, DefaultValuePipe, Delete, Get, HttpCode, Param, ParseEnumPipe,
  ParseIntPipe, Patch, Post, Put, Query,
} from "@nestjs/common";
import { CatalogService, Category } from "./catalog.service";

@Controller("categories")
export class CategoriesController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  findAll() {
    return this.catalog.findCategories();
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.catalog.findCategory(id);
  }

  @Post()
  create(@Body() body: Partial<Category>) {
    return this.catalog.createCategory(body);
  }
}
