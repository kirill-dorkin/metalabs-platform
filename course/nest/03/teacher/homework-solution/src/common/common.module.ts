import { Global, Module } from "@nestjs/common";
import { config, CONFIG, Config } from "../config";

// Форматтер денег — его создаёт фабрика из настроек
export const MONEY = "MONEY";
export type Money = (n: number) => string;

@Global()
@Module({
  providers: [
    { provide: CONFIG, useValue: config },
    { provide: MONEY, useFactory: (cfg: Config): Money => (n) => n + " " + cfg.currency, inject: [CONFIG] },
  ],
  exports: [CONFIG, MONEY],
})
export class CommonModule {}
