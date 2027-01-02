import { Body, Controller, Get, Post } from "@nestjs/common";
import { IsInt } from "class-validator";
import { CinemaService } from "./cinema.service";

class TicketDto {
  @IsInt({ message: "Место это целое число" })
  seat: number;
}

@Controller()
export class CinemaController {
  constructor(private cinema: CinemaService) {}

  @Get("seats")
  seats() {
    return this.cinema.free();
  }

  @Post("tickets")
  buy(@Body() dto: TicketDto) {
    return this.cinema.buy(dto.seat);
  }
}
