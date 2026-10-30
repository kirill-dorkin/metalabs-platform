// Сервис меню: данные и правила
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";

export type Drink = { id: number; title: string; price: number };

@Injectable()
export class MenuService {
  private menu: Drink[] = [
    { id: 1, title: "Латте", price: 250 },
    { id: 2, title: "Раф", price: 280 },
    { id: 3, title: "Капучино", price: 230 },
  ];

  findAll(max?: number) {
    return max ? this.menu.filter((d) => d.price <= max) : this.menu;
  }

  findOne(id: number) {
    const drink = this.menu.find((d) => d.id === id);
    if (!drink) throw new NotFoundException("Нет напитка " + id);
    return drink;
  }

  create(body: { title?: string; price?: number }) {
    if (!body.title || !body.price || body.price <= 0) throw new BadRequestException("Нужны title и price");
    const drink = { id: Math.max(0, ...this.menu.map((d) => d.id)) + 1, title: body.title, price: body.price };
    this.menu.push(drink);
    return drink;
  }
}
