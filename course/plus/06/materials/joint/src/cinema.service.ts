import { ConflictException, HttpException, Injectable, NotFoundException } from "@nestjs/common";
import { Bank } from "./bank";

const PRICE = 300;

@Injectable()
export class CinemaService {
  private seats = [1, 2, 3, 4, 5];
  private sold: number[] = [];

  constructor(private bank: Bank) {}

  // свободные места
  free() {
    return this.seats.filter((seat) => !this.sold.includes(seat));
  }

  buy(seat: number) {
    if (!this.seats.includes(seat)) throw new NotFoundException("Такого места нет");
    if (this.sold.includes(seat)) throw new ConflictException("Место уже продано");
    this.sold.push(seat);
    if (!this.bank.pay(PRICE)) throw new HttpException("Банк отказал", 402);
    return { seat, price: PRICE };
  }
}
