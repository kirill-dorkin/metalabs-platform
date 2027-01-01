import { Inject, Injectable } from "@nestjs/common";

// на что переводим сомы: название и цена
export const DISH = "DISH";
export type Dish = { name: string; price: number };

// кассир: договор и два разных характера
export const CASHIER = "CASHIER";
export interface Cashier {
  say(som: number): { answer: string };
}

@Injectable()
export class StrictCashier implements Cashier {
  say(som: number) {
    return { answer: "К выдаче: " + som + " сом. Следующий!" };
  }
}

@Injectable()
export class FunnyCashier implements Cashier {
  constructor(@Inject(DISH) private readonly dish: Dish) {}

  say(som: number) {
    const count = Math.floor(som / this.dish.price);
    return { answer: "Держите " + som + " сом! Порций " + this.dish.name + " выйдет: " + count };
  }
}
