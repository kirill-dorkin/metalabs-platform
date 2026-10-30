// Книги: список с поиском ?q=, добавить, удалить — API готов
import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post, Query } from "@nestjs/common";
import { IsInt, IsString, Length, Max, Min } from "class-validator";
import { PrismaService } from "../prisma.service";

export class BookDto {
  @IsString() @Length(1, 100, { message: "$property: от 1 до 100 символов" }) title: string;
  @IsString() @Length(2, 60, { message: "$property: от 2 до 60 символов" }) author: string;
  @IsInt() @Min(1, { message: "$property: от 1 до 5" }) @Max(5, { message: "$property: от 1 до 5" }) rating: number;
}

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}
  list(q?: string) {
    const where = q ? { OR: [{ title: { contains: q } }, { author: { contains: q } }] } : {};
    return this.prisma.book.findMany({ where, orderBy: { id: "asc" } });
  }
  create(dto: BookDto) { return this.prisma.book.create({ data: dto }); }
  async remove(id: number) {
    if (!(await this.prisma.book.findUnique({ where: { id } }))) throw new NotFoundException("Нет книги " + id);
    await this.prisma.book.delete({ where: { id } });
  }
}

@Controller("books")
export class BooksController {
  constructor(private readonly books: BooksService) {}
  @Get() list(@Query("q") q?: string) { return this.books.list(q?.trim() || undefined); }
  @Post() create(@Body() dto: BookDto) { return this.books.create(dto); }
  @Delete(":id") @HttpCode(204) remove(@Param("id", ParseIntPipe) id: number) { return this.books.remove(id); }
}

@Module({ controllers: [BooksController], providers: [BooksService] })
export class BooksModule {}
