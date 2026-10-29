import { Body, ConflictException, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseBoolPipe, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

const isCode = (e: unknown, code: string) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;

@Injectable()
export class LibraryService {
  constructor(private readonly prisma: PrismaService) {}

  createAuthor(name: string) { return this.prisma.author.create({ data: { name } }); }

  async author(id: number) {
    const author = await this.prisma.author.findUnique({ where: { id }, include: { books: { orderBy: { year: "asc" } } } });
    if (!author) throw new NotFoundException("Нет автора " + id);
    return author;
  }

  async createBook(data: { title: string; year: number; authorId: number }) {
    try {
      return await this.prisma.book.create({ data });
    } catch (e) {
      if (isCode(e, "P2002")) throw new ConflictException("Эта книга у автора уже есть");
      if (isCode(e, "P2003")) throw new NotFoundException("Нет автора " + data.authorId);
      throw e;
    }
  }

  books(available?: boolean) {
    return this.prisma.book.findMany({ where: available === undefined ? {} : { available }, orderBy: { id: "asc" } });
  }

  async updateBook(id: number, data: { available?: boolean; title?: string }) {
    try {
      return await this.prisma.book.update({ where: { id }, data });
    } catch (e) {
      if (isCode(e, "P2025")) throw new NotFoundException("Нет книги " + id);
      throw e;
    }
  }

  async removeAuthor(id: number) {
    try {
      await this.prisma.author.delete({ where: { id } });
    } catch (e) {
      if (isCode(e, "P2003")) throw new ConflictException("У автора есть книги — сначала удалите их");
      if (isCode(e, "P2025")) throw new NotFoundException("Нет автора " + id);
      throw e;
    }
  }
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
