import { Module } from "@nestjs/common";
import { Clock } from "./clock";
import { VotesController } from "./votes.controller";
import { VotesService } from "./votes.service";

@Module({ controllers: [VotesController], providers: [VotesService, Clock] })
export class AppModule {}
