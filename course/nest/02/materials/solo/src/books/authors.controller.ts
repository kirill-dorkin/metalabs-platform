// Авторы — заготовка. Маршрут пишем по ТЗ (src/TASK.ts, шаг 3).
import { Controller, Get, Param } from "@nestjs/common";
import { BooksService } from "./books.service";

@Controller("authors")
export class AuthorsController {
  constructor(private readonly booksService: BooksService) {}
}
