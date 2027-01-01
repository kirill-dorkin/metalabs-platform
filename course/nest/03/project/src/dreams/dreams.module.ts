import { Module } from "@nestjs/common";
import { RatesModule } from "../rates/rates.module";
import { DreamsController } from "./dreams.controller";
import { dreams, DREAMS } from "./dreams";

// ▸ 5
@Module({
  imports: [RatesModule],
  controllers: [DreamsController],
  providers: [{ provide: DREAMS, useValue: dreams }],
})
// ◂
export class DreamsModule {}
