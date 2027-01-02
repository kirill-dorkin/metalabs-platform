import { Body, Controller, Get, Post } from "@nestjs/common";
import { IsString } from "class-validator";
import { VotesService } from "./votes.service";

class VoteDto {
  @IsString()
  name: string;
}

@Controller("votes")
export class VotesController {
  constructor(private votes: VotesService) {}

  @Get("winner")
  winner() {
    return this.votes.winner();
  }

  @Post()
  vote(@Body() dto: VoteDto) {
    return this.votes.vote(dto.name);
  }
}
