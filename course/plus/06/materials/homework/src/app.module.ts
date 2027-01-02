import { Module } from "@nestjs/common";
import { CityMap } from "./city-map";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";

@Module({ controllers: [OrdersController], providers: [OrdersService, CityMap] })
export class AppModule {}
