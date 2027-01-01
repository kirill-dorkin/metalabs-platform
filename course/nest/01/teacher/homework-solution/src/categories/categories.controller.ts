// Контроллер категорий: stats выше :id
import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { CategoriesService, type Category } from "./categories.service";

@Controller("categories")
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  findAll(@Query("q") q?: string) {
    return this.categories.findAll(q);
  }

  @Get("stats")
  stats() {
    return this.categories.stats();
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.categories.findOne(id);
  }

  @Post()
  create(@Body() body: { name: string; slug: string }) {
    return this.categories.create(body);
  }

  // БОНУС
  @Patch(":id")
  update(@Param("id", ParseIntPipe) id: number, @Body() body: Partial<Category>) {
    return this.categories.update(id, body);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseIntPipe) id: number) {
    this.categories.remove(id);
  }
}
