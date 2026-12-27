import { Body, Controller, Delete, Get, HttpCode, Module, Param, ParseBoolPipe, ParseIntPipe, Patch, Post, Query } from '@nestjs/common'
import { LibraryService } from './library.service'

@Controller()
export class LibraryController {
  constructor(private readonly library: LibraryService) {}
  @Post('authors') createAuthor(@Body('name') name: string) { return this.library.createAuthor(name) }
  @Get('authors/:id') author(@Param('id', ParseIntPipe) id: number) { return this.library.author(id) }
  @Delete('authors/:id') @HttpCode(204) removeAuthor(@Param('id', ParseIntPipe) id: number) { return this.library.removeAuthor(id) }
  @Post('books') createBook(@Body() body: { title: string; year: number; authorId: number }) { return this.library.createBook(body) }
  @Get('books') books(@Query('available', new ParseBoolPipe({ optional: true })) available?: boolean) { return this.library.books(available) }
  @Patch('books/:id') updateBook(@Param('id', ParseIntPipe) id: number, @Body() body: { available?: boolean; title?: string }) { return this.library.updateBook(id, body) }
}

@Module({ controllers: [LibraryController], providers: [LibraryService] })
export class LibraryModule {}
