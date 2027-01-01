// Сервис библиотеки — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Injectable, NotFoundException } from "@nestjs/common";

export type Book = { id: number; title: string; author: string; year: number; available: boolean };
export enum Sort { Id = "id", Title = "title", Year = "year", YearDesc = "-year" }

@Injectable()
export class BooksService {
  private books: Book[] = [
    { id: 1, title: "Мастер и Маргарита", author: "Булгаков", year: 1967, available: true },
    { id: 2, title: "Собачье сердце", author: "Булгаков", year: 1987, available: false },
    { id: 3, title: "Белый пароход", author: "Айтматов", year: 1970, available: true },
    { id: 4, title: "Джамиля", author: "Айтматов", year: 1958, available: true },
    { id: 5, title: "Чистый код", author: "Мартин", year: 2008, available: false },
  ];

  findAll(page: number, limit: number, sort: Sort) {
    let list = this.books;
    const sorted = [...list].sort((a, b) =>
      sort === Sort.Title ? a.title.localeCompare(b.title)
      : sort === Sort.Year ? a.year - b.year
      : sort === Sort.YearDesc ? b.year - a.year
      : a.id - b.id);
    const start = (page - 1) * limit;
    return {
      items: sorted.slice(start, start + limit),
      total: sorted.length,
      page,
      pages: Math.max(1, Math.ceil(sorted.length / limit)),
    };
  }

  findOne(id: number) {
    const book = this.books.find((b) => b.id === id);
    if (!book) throw new NotFoundException("Нет книги " + id);
    return book;
  }
}
