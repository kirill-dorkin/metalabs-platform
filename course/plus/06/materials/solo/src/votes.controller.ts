import { Body, Controller, Post } from "@nestjs/common";
import { IsString } from "class-validator";
import { VotesService } from "./votes.service";

class VoteDto {
  @IsString()
  name: string;
}

@Controller("votes")
export class VotesController {
  constructor(private votes: VotesService) {}

  @Post()
  vote(@Body() dto: VoteDto) {
    return this.votes.vote(dto.name);
  }
}
