// Сервис библиотеки — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Injectable, NotFoundException } from "@nestjs/common";

export type Book = { id: number; title: string; author: string; year: number; available: boolean };

@Injectable()
export class BooksService {
  private books: Book[] = [
    { id: 1, title: "Мастер и Маргарита", author: "Булгаков", year: 1967, available: true },
    { id: 2, title: "Собачье сердце", author: "Булгаков", year: 1987, available: false },
    { id: 3, title: "Белый пароход", author: "Айтматов", year: 1970, available: true },
    { id: 4, title: "Джамиля", author: "Айтматов", year: 1958, available: true },
    { id: 5, title: "Чистый код", author: "Мартин", year: 2008, available: false },
  ];

  findAll() {
    return this.books;
  }

  findOne(id: number) {
    const book = this.books.find((b) => b.id === id);
    if (!book) throw new NotFoundException("Нет книги " + id);
    return book;
  }
}
