import { Module } from "@nestjs/common";
import { RatesModule } from "../rates/rates.module";
import { CASHIER, DISH, FunnyCashier, StrictCashier } from "./cashier";
import { ExchangeController } from "./exchange.controller";

// ▸ 3
@Module({
  imports: [RatesModule],
  controllers: [ExchangeController],
  providers: [
    { provide: DISH, useValue: { name: "лагмана", price: 250 } },
    { provide: CASHIER, useClass: FunnyCashier },
  ],
})
// ◂
export class ExchangeModule {}
