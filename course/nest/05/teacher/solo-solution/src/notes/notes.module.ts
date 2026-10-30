import { Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post, UseGuards } from "@nestjs/common";
import { User } from "../common/user.decorator";
import { UserGuard } from "../common/user.guard";

type Note = { id: number; owner: string; text: string };

@Injectable()
export class NotesService {
  private notes: Note[] = [];
  mine(user: string) { return this.notes.filter((n) => n.owner === user); }
  create(user: string, text: string) {
    const note = { id: this.notes.length + 1, owner: user, text };
    this.notes.push(note);
    return note;
  }
  remove(user: string, id: number) {
    const note = this.notes.find((n) => n.id === id);
    if (!note) throw new NotFoundException("Нет заметки " + id);
    if (note.owner !== user) throw new ForbiddenException("Чужая заметка");
    this.notes = this.notes.filter((n) => n.id !== id);
  }
}

@Controller("notes")
@UseGuards(UserGuard)
export class NotesController {
  constructor(private readonly notes: NotesService) {}
  @Get() mine(@User() user: string) { return this.notes.mine(user); }
  @Post() create(@User() user: string, @Body("text") text: string) { return this.notes.create(user, text); }
  @Delete(":id") @HttpCode(204) remove(@User() user: string, @Param("id", ParseIntPipe) id: number) { this.notes.remove(user, id); }
}

@Module({ controllers: [NotesController], providers: [NotesService] })
export class NotesModule {}
