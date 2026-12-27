import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common'
import { User } from '../common/user.decorator'
import { UserGuard } from '../common/user.guard'
import { NotesService } from './notes.service'

@UseGuards(UserGuard)
@Controller('notes')
export class NotesController {
  constructor(private readonly service: NotesService) {}

  @Get()
  my(@User() who: string) { return this.service.my(who) }

  @Post()
  add(@Body('text') text: string, @User() who: string) { return this.service.add(who, text) }

  @HttpCode(204)
  @Delete(':id')
  drop(@Param('id', ParseIntPipe) id: number, @User() who: string) { this.service.drop(id, who) }
}
