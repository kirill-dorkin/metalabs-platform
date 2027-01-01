import { Global, Module } from "@nestjs/common";
import { config, CONFIG, Config, MONEY } from "../config";

@Global()
@Module({
  providers: [
    { provide: CONFIG, useValue: config },
    { provide: MONEY, inject: [CONFIG], useFactory: (cfg: Config) => (n: number) => n + " " + cfg.currency },
  ],
  exports: [CONFIG, MONEY],
})
export class CommonModule {}
