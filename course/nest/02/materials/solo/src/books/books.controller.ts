// Контроллер библиотеки — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, DefaultValuePipe, Get, Param, ParseEnumPipe, ParseIntPipe, Query } from "@nestjs/common";
import { BooksService, Sort } from "./books.service";

@Controller("books")
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @Get()
  findAll(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(2), ParseIntPipe) limit: number,
    @Query("sort", new DefaultValuePipe(Sort.Id), new ParseEnumPipe(Sort)) sort: Sort,
  ) {
    return this.booksService.findAll(page, limit, sort);
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.booksService.findOne(id);
  }
}
