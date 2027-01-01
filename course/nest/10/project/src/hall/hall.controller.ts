import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { BookingDto, MoveDto } from "./dto";
import { HallService } from "./hall.service";

@Controller()
export class HallController {
  constructor(private readonly hall: HallService) {}

  @Get("tables")
  tables() {
    return this.hall.tables();
  }

  @Get("cake")
  cake() {
    return this.hall.cake();
  }

  @Get("bookings")
  bookings() {
    return this.hall.bookings();
  }

  @Post("bookings")
  book(@Body() dto: BookingDto) {
    return this.hall.book(dto);
  }

  @Patch("bookings/:id/table")
  move(@Param("id", ParseIntPipe) id: number, @Body() dto: MoveDto) {
    return this.hall.move(id, dto.tableId);
  }

  @Delete("bookings")
  @HttpCode(204)
  async newEvening() {
    await this.hall.newEvening();
  }
}
