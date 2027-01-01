import { Injectable, NotFoundException } from "@nestjs/common";

export type GameRecord = { id: number; nick: string; score: number; motto?: string };

@Injectable()
export class RecordsService {
  // сюда впишите рекорды своих друзей
  private records: GameRecord[] = [
    { id: 1, nick: "Айдай", score: 310 },
    { id: 2, nick: "Тимур", score: 280 },
    { id: 3, nick: "Нурлан", score: 150 },
  ];

  // таблица: от лучшего результата к худшему
  top() {
    return [...this.records]
      .sort((a, b) => b.score - a.score)
      .map((r, i) => `${i + 1}. ${r.nick}: ${r.score}` + (r.motto ? ` «${r.motto}»` : ""));
  }

  add(dto: Partial<GameRecord>) {
    const record = { id: this.records.length + 1, ...dto } as GameRecord;
    this.records.push(record);
    return record;
  }

  update(id: number, dto: Partial<GameRecord>) {
    const record = this.records.find((r) => r.id === id);
    if (!record) throw new NotFoundException("Нет рекорда " + id);
    return Object.assign(record, dto);
  }
}
