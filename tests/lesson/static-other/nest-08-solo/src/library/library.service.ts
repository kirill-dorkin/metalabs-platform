import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { codeOf } from './library.errors'

@Injectable()
export class LibraryService {
  constructor(private db: PrismaService) {}

  createAuthor(name: string) {
    return this.db.author.create({ data: { name } })
  }

  async author(id: number) {
    const found = await this.db.author.findFirst({ where: { id }, include: { books: { orderBy: { year: 'asc' } } } })
    if (found) return found
    throw new NotFoundException(`Нет автора ${id}`)
  }

  createBook(input: { title: string; year: number; authorId: number }) {
    return this.db.book.create({ data: input }).catch(err => {
      switch (codeOf(err)) {
        case 'P2002': throw new ConflictException('Эта книга у автора уже есть')
        case 'P2003': throw new NotFoundException(`Нет автора ${input.authorId}`)
        default: throw err
      }
    })
  }

  books(available?: boolean) {
    const where = available === undefined ? undefined : { available }
    return this.db.book.findMany({ where, include: { author: true } })
  }

  async updateBook(id: number, changes: { available?: boolean; title?: string }) {
    try {
      const book = await this.db.book.update({ data: changes, where: { id } })
      return book
    } catch (err) {
      if (codeOf(err) === 'P2025') throw new NotFoundException(`Нет книги ${id}`)
      throw err
    }
  }

  async removeAuthor(id: number) {
    try {
      await this.db.author.delete({ where: { id } })
    } catch (err: any) {
      if (err.code === 'P2003') throw new ConflictException('У автора есть книги - сначала удалите их')
      if (err.code === 'P2025') throw new NotFoundException(`Нет автора ${id}`)
      throw err
    }
  }
}
