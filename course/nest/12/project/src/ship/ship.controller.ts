import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, UseGuards } from "@nestjs/common";
import { TicketDto } from "./dto";
import { Passenger, TicketData } from "./passenger.decorator";
import { ShipService } from "./ship.service";
import { TicketGuard } from "./ticket.guard";

@Controller()
export class ShipController {
  constructor(private readonly ship: ShipService) {}

  // касса и список окон открыты всем
  @Post("tickets")
  buy(@Body() dto: TicketDto) {
    return this.ship.buy(dto.name);
  }

  @Get("windows")
  windows() {
    return this.ship.windows();
  }

  // к окнам пускает охрана
  @UseGuards(TicketGuard)
  @Post("windows/:id")
  sit(@Param("id", ParseIntPipe) id: number, @Passenger() user: TicketData) {
    return this.ship.sit(id, user);
  }

  @UseGuards(TicketGuard)
  @Delete("windows/:id")
  @HttpCode(204)
  leave(@Param("id", ParseIntPipe) id: number, @Passenger() user: TicketData) {
    return this.ship.leave(id, user);
  }
}
