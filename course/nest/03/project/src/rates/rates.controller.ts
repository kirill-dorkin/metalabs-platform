import { Body, Controller, Get, Param, Patch } from "@nestjs/common";
import { RatesService } from "./rates.service";

@Controller("rates")
export class RatesController {
  constructor(private readonly rates: RatesService) {}

  @Get()
  findAll() {
    return this.rates.findAll();
  }

  // ▸ 4
  @Patch(":code")
  change(
    @Param("code") code: string,
    @Body() body: { rate: number },
  ) {
    return this.rates.change(code, body.rate);
  }
  // ◂
}
