import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Freezer } from "./freezer";

@Injectable()
export class IceService {
  private ice = [
    { id: 1, name: "Пломбир", left: 5 },
    { id: 2, name: "Фисташка", left: 1 },
  ];

  constructor(private freezer: Freezer) {}

  list() {
    return this.ice;
  }

  buy(id: number) {
    const item = this.ice.find((one) => one.id === id);
    if (!item) throw new NotFoundException("Такого вкуса нет");
    if (item.left === 0) throw new ConflictException(`${item.name}: закончилась`);
    item.left -= 1;
    return { name: item.name, state: this.freezer.temperature() > 0 ? "лужа" : "рожок" };
  }

  fill(name: string) {
    const item = { id: this.ice.length + 1, name, left: 10 };
    this.ice.push(item);
    return item;
  }
}
