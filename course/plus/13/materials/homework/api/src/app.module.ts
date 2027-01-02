import { Module } from "@nestjs/common";
import { ClubGateway } from "./club.gateway";

@Module({ providers: [ClubGateway] })
export class AppModule {}
