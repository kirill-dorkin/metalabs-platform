import { Controller, Get, Param, ParseIntPipe } from "@nestjs/common";
import { ChallengesService } from "./challenges.service";

@Controller("players")
export class PlayersController {
  constructor(private readonly challenges: ChallengesService) {}

  // ▸ 5
  @Get(":id/challenges")
  score(@Param("id", ParseIntPipe) id: number) {
    return this.challenges.score(id);
  }
  // ◂
}
