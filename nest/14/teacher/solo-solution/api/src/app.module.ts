import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma.service";
import { BooksModule } from "./books/books.module";

@Module({ imports: [PrismaModule, BooksModule] })
export class AppModule {}
