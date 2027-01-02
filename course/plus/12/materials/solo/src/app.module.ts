import { Module } from "@nestjs/common";
import { StationGateway } from "./station.gateway";

@Module({ providers: [StationGateway] })
export class AppModule {}
