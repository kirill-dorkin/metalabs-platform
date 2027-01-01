import { Module } from "@nestjs/common";
import { DreamsModule } from "./dreams/dreams.module";
import { ExchangeModule } from "./exchange/exchange.module";
import { RatesModule } from "./rates/rates.module";

@Module({ imports: [RatesModule, ExchangeModule, DreamsModule] })
export class AppModule {}
