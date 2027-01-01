// Авторы: вложенный маршрут, фамилия из адреса
import { Controller, Get, Param } from "@nestjs/common";
import { BooksService } from "./books.service";

@Controller("authors")
export class AuthorsController {
  constructor(private readonly booksService: BooksService) {}

  @Get(":name/books")
  books(@Param("name") name: string) {
    return this.booksService.byAuthor(name);
  }
}
