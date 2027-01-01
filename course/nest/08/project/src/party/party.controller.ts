import { Body, Controller, Get, Post } from "@nestjs/common";
import { Order, PartyService } from "./party.service";

@Controller()
export class PartyController {
  constructor(private readonly party: PartyService) {}

  @Post("tracks")
  order(@Body() body: Order) {
    return this.party.order(body);
  }

  @Get("tracks")
  playlist() {
    return this.party.playlist();
  }

  @Get("guests")
  guests() {
    return this.party.guests();
  }
}
