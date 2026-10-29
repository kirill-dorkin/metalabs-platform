// Библиотека — заготовка: пути готовы, запросы пишем по ТЗ (src/TASK.ts).
import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotImplementedException, Param, ParseBoolPipe, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";

@Injectable()
export class LibraryService {
  // пишем по ТЗ (src/TASK.ts)
  async createAuthor(name: string): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async author(id: number): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async createBook(data: { title: string; year: number; authorId: number }): Promise<unknown> { throw new NotImplementedException("Шаг 3"); }
  async books(available?: boolean): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async updateBook(id: number, data: { available?: boolean; title?: string }): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async removeAuthor(id: number): Promise<void> { throw new NotImplementedException("Шаг 5"); }
}

@Controller()
export class LibraryController {
  constructor(private readonly library: LibraryService) {}
  @Post("authors") createAuthor(@Body("name") name: string) { return this.library.createAuthor(name); }
  @Get("authors/:id") author(@Param("id", ParseIntPipe) id: number) { return this.library.author(id); }
  @Delete("authors/:id") @HttpCode(204) removeAuthor(@Param("id", ParseIntPipe) id: number) { return this.library.removeAuthor(id); }
  @Post("books") createBook(@Body() body: { title: string; year: number; authorId: number }) { return this.library.createBook(body); }
  @Get("books") books(@Query("available", new ParseBoolPipe({ optional: true })) available?: boolean) { return this.library.books(available); }
  @Patch("books/:id") updateBook(@Param("id", ParseIntPipe) id: number, @Body() body: { available?: boolean; title?: string }) { return this.library.updateBook(id, body); }
}

@Module({ controllers: [LibraryController], providers: [LibraryService] })
export class LibraryModule {}
