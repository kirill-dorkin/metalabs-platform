import { Controller, Get, Inject } from "@nestjs/common";
import { RatesService } from "../rates/rates.service";
import { Dream, DREAMS } from "./dreams";

@Controller("dreams")
export class DreamsController {
  constructor(
    private readonly rates: RatesService,
    @Inject(DREAMS) private readonly dreams: Dream[],
  ) {}

  // сколько долларов накопить на каждую мечту
  @Get()
  findAll() {
    const { rate } = this.rates.findOne("USD");
    return this.dreams.map((d) => ({ title: d.title, dollars: Math.ceil(d.price / rate) }));
  }
}
