import { Body, Controller, DefaultValuePipe, Delete, Get, HttpCode, HttpStatus, Param, ParseBoolPipe, ParseEnumPipe, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common'
import { BooksService, Sort } from './books.service'
import type { Book } from './books.service'

@Controller('/books')
export class BooksController {
  constructor(private service: BooksService) {}

  @Delete('/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param('id', ParseIntPipe) bookId: number): void {
    this.service.delete(bookId)
  }

  @Patch('/:id')
  change(@Param('id', ParseIntPipe) bookId: number, @Body() part: Partial<Book>) {
    return this.service.change(bookId, part)
  }

  @Put('/:id')
  replace(@Param('id', ParseIntPipe) bookId: number, @Body() full: Book) {
    return this.service.replace(bookId, full)
  }

  @Post()
  create(@Body() body: Partial<Book>) {
    return this.service.create(body)
  }

  @Get()
  search(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(2), ParseIntPipe) limit: number,
    @Query('sort', new ParseEnumPipe(Sort, { optional: true })) sort?: Sort,
    @Query('author') author?: string,
    @Query('available', new ParseBoolPipe({ optional: true })) available?: boolean,
  ) {
    return this.service.search({ page, limit, sort, author, available })
  }

  @Get('/:id')
  getOne(@Param('id', ParseIntPipe) bookId: number) {
    return this.service.getOne(bookId)
  }
}
