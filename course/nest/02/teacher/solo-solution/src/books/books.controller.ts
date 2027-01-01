// Контроллер библиотеки: пути, параметры, коды
import {
  Body, Controller, DefaultValuePipe, Delete, Get, HttpCode, Param, ParseBoolPipe,
  ParseEnumPipe, ParseIntPipe, Patch, Post, Put, Query,
} from "@nestjs/common";
import { Book, BooksService, Sort } from "./books.service";

@Controller("books")
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @Get()
  findAll(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(2), ParseIntPipe) limit: number,
    @Query("sort", new DefaultValuePipe(Sort.Id), new ParseEnumPipe(Sort)) sort: Sort,
    @Query("author") author?: string,
    @Query("available", new ParseBoolPipe({ optional: true })) available?: boolean,
  ) {
    return this.booksService.findAll(page, limit, sort, author, available);
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.booksService.findOne(id);
  }

  @Post()
  create(@Body() body: Partial<Book>) {
    return this.booksService.create(body);
  }

  @Post(":id/loans")
  lend(@Param("id", ParseIntPipe) id: number) {
    return this.booksService.lend(id);
  }

  @Put(":id")
  replace(@Param("id", ParseIntPipe) id: number, @Body() body: Partial<Book>) {
    return this.booksService.replace(id, body);
  }

  @Patch(":id")
  update(@Param("id", ParseIntPipe) id: number, @Body() body: Partial<Book>) {
    return this.booksService.update(id, body);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseIntPipe) id: number) {
    this.booksService.remove(id);
  }
}
