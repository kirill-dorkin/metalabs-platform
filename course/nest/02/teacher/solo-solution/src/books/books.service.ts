// Сервис библиотеки: книги, страницы, сортировка, правила
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";

export type Book = { id: number; title: string; author: string; year: number; available: boolean };
export enum Sort { Id = "id", Title = "title", Year = "year", YearDesc = "-year" }
export type ListQuery = { page: number; limit: number; sort: Sort; author?: string; available?: boolean };

const THIS_YEAR = new Date().getFullYear();

@Injectable()
export class BooksService {
  private books: Book[] = [
    { id: 1, title: "Мастер и Маргарита", author: "Булгаков", year: 1967, available: true },
    { id: 2, title: "Собачье сердце", author: "Булгаков", year: 1987, available: false },
    { id: 3, title: "Белый пароход", author: "Айтматов", year: 1970, available: true },
    { id: 4, title: "Джамиля", author: "Айтматов", year: 1958, available: true },
    { id: 5, title: "Чистый код", author: "Мартин", year: 2008, available: false },
  ];

  findAll(q: ListQuery) {
    let list = this.books;
    if (q.author) list = list.filter((b) => b.author.toLowerCase().includes(q.author!.toLowerCase()));
    if (q.available !== undefined) list = list.filter((b) => b.available === q.available);
    const sorted = [...list].sort((a, b) =>
      q.sort === Sort.Title ? a.title.localeCompare(b.title)
      : q.sort === Sort.Year ? a.year - b.year
      : q.sort === Sort.YearDesc ? b.year - a.year
      : a.id - b.id);
    const start = (q.page - 1) * q.limit;
    return { items: sorted.slice(start, start + q.limit), total: sorted.length, page: q.page, pages: Math.max(1, Math.ceil(sorted.length / q.limit)) };
  }

  findOne(id: number) {
    const book = this.books.find((b) => b.id === id);
    if (!book) throw new NotFoundException("Нет книги " + id);
    return book;
  }

  private check(body: Partial<Book>) {
    if (!body.title || !body.author || !body.year || body.year > THIS_YEAR) {
      throw new BadRequestException("Нужны title, author и год не из будущего");
    }
  }

  create(body: Partial<Book>) {
    this.check(body);
    const book: Book = { id: Math.max(0, ...this.books.map((b) => b.id)) + 1, title: body.title!, author: body.author!, year: body.year!, available: body.available ?? true };
    this.books.push(book);
    return book;
  }

  replace(id: number, body: Partial<Book>) {
    const book = this.findOne(id);
    this.check(body);
    if (body.available === undefined) throw new BadRequestException("PUT заменяет целиком: нужен и available");
    Object.assign(book, { title: body.title, author: body.author, year: body.year, available: body.available });
    return book;
  }

  update(id: number, body: Partial<Book>) {
    const book = this.findOne(id);
    const { id: _ignored, ...changes } = body;
    Object.assign(book, changes);
    return book;
  }

  remove(id: number) {
    this.findOne(id);
    this.books = this.books.filter((b) => b.id !== id);
  }
}
