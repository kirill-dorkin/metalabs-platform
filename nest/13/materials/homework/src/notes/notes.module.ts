// Заметки: у каждого свои. Удалить может владелец или админ
import { Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post } from "@nestjs/common";
import { IsString, Length } from "class-validator";
import { CurrentUser, TokenUser } from "../auth/current-user.decorator";
import { PrismaService } from "../prisma/prisma.service";

export class NoteDto {
  @IsString() @Length(1, 200) text: string;
}

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}
  mine(userId: number) { return this.prisma.note.findMany({ where: { userId }, orderBy: { id: "asc" } }); }
  create(userId: number, text: string) { return this.prisma.note.create({ data: { userId, text } }); }
  // политика: владелец ИЛИ админ
  async remove(user: TokenUser, id: number) {
    const note = await this.prisma.note.findUnique({ where: { id } });
    if (!note) throw new NotFoundException("Нет заметки " + id);
    if (note.userId !== user.sub && user.role !== "admin") throw new ForbiddenException("Чужая заметка");
    await this.prisma.note.delete({ where: { id } });
  }
}

@Controller("notes")
export class NotesController {
  constructor(private readonly notes: NotesService) {}
  @Get() mine(@CurrentUser() user: TokenUser) { return this.notes.mine(user.sub); }
  @Post() create(@CurrentUser() user: TokenUser, @Body() dto: NoteDto) { return this.notes.create(user.sub, dto.text); }
  @Delete(":id") @HttpCode(204) remove(@CurrentUser() user: TokenUser, @Param("id", ParseIntPipe) id: number) { return this.notes.remove(user, id); }
}

@Module({ controllers: [NotesController], providers: [NotesService] })
export class NotesModule {}
