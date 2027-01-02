import { Module } from "@nestjs/common";
import { Bank } from "./bank";
import { CinemaController } from "./cinema.controller";
import { CinemaService } from "./cinema.service";

@Module({ controllers: [CinemaController], providers: [CinemaService, Bank] })
export class AppModule {}
