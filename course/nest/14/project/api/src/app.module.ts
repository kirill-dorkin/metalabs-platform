import { Module } from "@nestjs/common";
import { SeaController } from "./sea.controller";
import { SeaService } from "./sea.service";

@Module({ controllers: [SeaController], providers: [SeaService] })
export class AppModule {}
