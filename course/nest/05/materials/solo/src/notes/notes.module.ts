// Заметки — заготовка: кто пишет, берём из заголовка в каждом методе. Дорабатываем по ТЗ (src/TASK.ts).
import { Body, Controller, Delete, Get, Headers, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post } from "@nestjs/common";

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
    this.notes = this.notes.filter((n) => n.id !== id);
  }
}

@Controller("notes")
export class NotesController {
  constructor(private readonly notes: NotesService) {}
  @Get() mine(@Headers("x-user") user: string) { return this.notes.mine(user); }
  @Post() create(@Headers("x-user") user: string, @Body("text") text: string) { return this.notes.create(user, text); }
  @Delete(":id") @HttpCode(204) remove(@Headers("x-user") user: string, @Param("id", ParseIntPipe) id: number) { this.notes.remove(user, id); }
}

@Module({ controllers: [NotesController], providers: [NotesService] })
export class NotesModule {}
