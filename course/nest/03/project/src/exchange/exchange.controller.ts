import { Controller, Get, Inject, Param, ParseIntPipe, Query } from "@nestjs/common";
import { RatesService } from "../rates/rates.service";
import { CASHIER, Cashier } from "./cashier";

@Controller("exchange")
export class ExchangeController {
  // ▸ 2
  constructor(
    private readonly rates: RatesService,
    @Inject(CASHIER) private readonly cashier: Cashier,
  ) {}

  @Get(":code")
  exchange(
    @Param("code") code: string,
    @Query("amount", ParseIntPipe) amount: number,
  ) {
    return this.cashier.say(this.rates.toSom(code, amount));
  }
  // ◂
}
