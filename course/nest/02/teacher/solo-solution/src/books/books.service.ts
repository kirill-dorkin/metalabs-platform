// Сервис библиотеки: книги, страницы, сортировка, правила
import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";

export type Book = { id: number; title: string; author: string; year: number; available: boolean };
export enum Sort { Id = "id", Title = "title", Year = "year", YearDesc = "-year" }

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

  findAll(page: number, limit: number, sort: Sort, author?: string, available?: boolean) {
    let list = this.books;
    if (author) list = list.filter((b) => b.author.toLowerCase().includes(author.toLowerCase()));
    if (available !== undefined) list = list.filter((b) => b.available === available);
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

  byAuthor(name: string) {
    const list = this.books.filter((b) => b.author === name);
    if (list.length === 0) throw new NotFoundException("Нет автора " + name);
    return list;
  }

  lend(id: number) {
    const book = this.findOne(id);
    if (!book.available) throw new ConflictException("Книга " + id + " уже выдана");
    book.available = false;
    return book;
  }

  // проверяет и возвращает поля: после этого TypeScript знает, что они есть
  private check(body: Partial<Book>) {
    const { title, author, year } = body;
    if (!title || !author || !year || year > THIS_YEAR) {
      throw new BadRequestException("Нужны title, author и год не из будущего");
    }
    return { title, author, year };
  }

  create(body: Partial<Book>) {
    const data = this.check(body);
    const book: Book = {
      id: Math.max(0, ...this.books.map((b) => b.id)) + 1,
      title: data.title, author: data.author, year: data.year, available: body.available ?? true,
    };
    this.books.push(book);
    return book;
  }

  replace(id: number, body: Partial<Book>) {
    const book = this.findOne(id);
    const data = this.check(body);
    if (body.available === undefined) throw new BadRequestException("PUT заменяет целиком: нужен и available");
    Object.assign(book, { title: data.title, author: data.author, year: data.year, available: body.available });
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
