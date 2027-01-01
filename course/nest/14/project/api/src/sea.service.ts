import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { SHIPS } from "./ships";
import { ShotDto } from "./shot.dto";

@Injectable()
export class SeaService {
  // выстрелы лежат в памяти: перезапустили сервер, и игра началась заново
  private shots: Record<string, string[]> = { "issyk-kul": ["А5", "Д2", "В4"], "son-kul": ["Г4", "А2", "В5"] };

  map(lake: string) {
    const ships = SHIPS[lake], fired = this.shots[lake];
    if (!ships) throw new NotFoundException("Нет озера " + lake);
    const cells: Record<string, string> = {};
    for (const cell of fired) {
      const ship = ships.find((s) => s.includes(cell));
      cells[cell] = !ship ? "miss" : ship.every((c) => fired.includes(c)) ? "sunk" : "hit";
    }
    const left = ships.filter((s) => !s.every((c) => fired.includes(c))).length;
    return { shots: fired.length, left, cells };
  }

  fire(shot: ShotDto) {
    const fired = this.shots[shot.lake];
    if (fired.includes(shot.cell)) throw new ConflictException("Сюда уже стреляли: " + shot.cell);
    fired.push(shot.cell);
    return shot;
  }

  clear(lake: string) {
    if (!SHIPS[lake]) throw new NotFoundException("Нет озера " + lake);
    this.shots[lake] = [];
  }
}
