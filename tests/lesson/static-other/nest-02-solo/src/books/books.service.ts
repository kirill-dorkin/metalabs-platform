import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'

export interface Book { id: number; title: string; author: string; year: number; available: boolean }
export enum Sort { Id = 'id', Title = 'title', Year = 'year', YearDesc = '-year' }

interface Filter { page: number; limit: number; sort?: Sort; author?: string; available?: boolean }

@Injectable()
export class BooksService {
  private data: Book[] = [
    { id: 1, title: 'Мастер и Маргарита', author: 'Булгаков', year: 1967, available: true },
    { id: 2, title: 'Собачье сердце', author: 'Булгаков', year: 1987, available: false },
    { id: 3, title: 'Белый пароход', author: 'Айтматов', year: 1970, available: true },
    { id: 4, title: 'Джамиля', author: 'Айтматов', year: 1958, available: true },
    { id: 5, title: 'Чистый код', author: 'Мартин', year: 2008, available: false },
  ]

  search(f: Filter) {
    let result = this.data.slice()
    if (f.author) {
      const needle = f.author.toLowerCase()
      result = result.filter(b => b.author.toLowerCase().includes(needle))
    }
    if (f.available !== undefined) result = result.filter(b => b.available === f.available)
    switch (f.sort) {
      case Sort.Title: result.sort((x, y) => x.title.localeCompare(y.title)); break
      case Sort.Year: result.sort((x, y) => x.year - y.year); break
      case Sort.YearDesc: result.sort((x, y) => y.year - x.year); break
    }
    const total = result.length
    const from = (f.page - 1) * f.limit
    return { items: result.slice(from, from + f.limit), total, page: f.page, pages: Math.ceil(total / f.limit) }
  }

  getOne(id: number): Book {
    const found = this.data.find(b => b.id === id)
    if (found === undefined) throw new NotFoundException(`Нет книги ${id}`)
    return found
  }

  create(input: Partial<Book>) {
    this.validate(input)
    const book: Book = { id: this.nextId(), title: input.title!, author: input.author!, year: input.year!, available: input.available ?? true }
    this.data.push(book)
    return book
  }

  replace(id: number, input: Book) {
    const book = this.getOne(id)
    this.validate(input)
    if (typeof input.available !== 'boolean') throw new BadRequestException('PUT заменяет целиком: нужен и available')
    book.title = input.title
    book.author = input.author
    book.year = input.year
    book.available = input.available
    return book
  }

  change(id: number, part: Partial<Book>) {
    return Object.assign(this.getOne(id), part, { id })
  }

  delete(id: number) {
    this.getOne(id)
    this.data = this.data.filter(b => b.id !== id)
  }

  private nextId() { return Math.max(...this.data.map(b => b.id)) + 1 }

  private validate(input: Partial<Book>) {
    const now = new Date().getFullYear()
    if (!input.title || !input.author || !input.year || input.year > now) {
      throw new BadRequestException('Нужны title, author и год не из будущего')
    }
  }
}
