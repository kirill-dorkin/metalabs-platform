import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'

type Note = { id: number; owner: string; text: string }

@Injectable()
export class NotesService {
  private all: Note[] = []

  my(who: string) { return this.all.filter(n => n.owner === who) }

  add(who: string, text: string) {
    this.all.push({ id: this.all.length + 1, owner: who, text })
    return this.all.at(-1)
  }

  drop(id: number, who: string) {
    const index = this.all.findIndex(n => n.id === id)
    if (index < 0) throw new NotFoundException('Нет заметки ' + id)
    this.assertOwner(this.all[index], who)
    this.all.splice(index, 1)
  }

  private assertOwner(note: Note, who: string) {
    if (note.owner !== who) throw new ForbiddenException('Чужая заметка')
  }
}
