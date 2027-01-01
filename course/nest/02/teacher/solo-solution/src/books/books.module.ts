import { Module } from "@nestjs/common";
import { AuthorsController } from "./authors.controller";
import { BooksController } from "./books.controller";
import { BooksService } from "./books.service";

// два контроллера, один общий сервис
@Module({ controllers: [BooksController, AuthorsController], providers: [BooksService] })
export class BooksModule {}
