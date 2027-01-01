import { Module } from "@nestjs/common";
import { ChallengesController } from "./challenges.controller";
import { ChallengesService } from "./challenges.service";
import { PlayersController } from "./players.controller";

// два контроллера, один общий сервис
@Module({
  controllers: [ChallengesController, PlayersController],
  providers: [ChallengesService],
})
export class ChallengesModule {}
