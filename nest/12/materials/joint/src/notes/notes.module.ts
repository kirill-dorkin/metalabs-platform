// Заметки — заготовка. ⚠ Кто владелец, берём из заголовка x-user-id — его подделает кто угодно.
// Переделываем на токен по ТЗ (src/TASK.ts).
import { Body, Controller, Delete, Get, Headers, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post } from "@nestjs/common";
import { IsString, Length } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

export class NoteDto {
  @IsString() @Length(1, 200) text: string;
}

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}
  mine(userId: number) { return this.prisma.note.findMany({ where: { userId }, orderBy: { id: "asc" } }); }
  create(userId: number, text: string) { return this.prisma.note.create({ data: { userId, text } }); }
  async remove(userId: number, id: number) {
    const note = await this.prisma.note.findUnique({ where: { id } });
    if (!note) throw new NotFoundException("Нет заметки " + id);
    await this.prisma.note.delete({ where: { id } }); // ⚠ удалит и чужую
  }
}

@Controller("notes")
export class NotesController {
  constructor(private readonly notes: NotesService) {}
  @Get() mine(@Headers("x-user-id") userId: string) { return this.notes.mine(Number(userId)); }
  @Post() create(@Headers("x-user-id") userId: string, @Body() dto: NoteDto) { return this.notes.create(Number(userId), dto.text); }
  @Delete(":id") @HttpCode(204) remove(@Headers("x-user-id") userId: string, @Param("id", ParseIntPipe) id: number) { return this.notes.remove(Number(userId), id); }
}

@Module({ controllers: [NotesController], providers: [NotesService] })
export class NotesModule {}
