import { Module } from "@nestjs/common";
import { PartyGateway } from "./party.gateway";

// шлюз (gateway) подключают в providers, как сервис
@Module({ providers: [PartyGateway] })
export class AppModule {}
