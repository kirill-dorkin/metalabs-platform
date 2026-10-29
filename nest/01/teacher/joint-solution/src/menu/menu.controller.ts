// Контроллер меню: пути → сервис
import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from "@nestjs/common";
import { MenuService } from "./menu.service";

@Controller("menu")
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get()
  findAll(@Query("max") max?: string) {
    return this.menuService.findAll(max ? Number(max) : undefined);
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.menuService.findOne(id);
  }

  @Post()
  create(@Body() body: { title?: string; price?: number }) {
    return this.menuService.create(body);
  }
}
