import { Injectable } from "@nestjs/common";

// Списывает деньги с карты. Этот банк учебный: всегда согласен
@Injectable()
export class Bank {
  pay(sum: number): boolean {
    return sum > 0;
  }
}
