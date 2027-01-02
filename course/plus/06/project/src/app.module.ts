import { Module } from "@nestjs/common";
import { Freezer } from "./freezer";
import { IceController } from "./ice.controller";
import { IceService } from "./ice.service";

@Module({ controllers: [IceController], providers: [IceService, Freezer] })
export class AppModule {}
