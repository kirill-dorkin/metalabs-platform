import { Controller, Delete, Get, Param, ParseIntPipe, Post } from "@nestjs/common";
import { ParkService } from "./park.service";

@Controller("dinos")
export class ParkController {
  constructor(private readonly park: ParkService) {}

  @Get()
  map() {
    return this.park.map();
  }

  @Get("wanted")
  wanted() {
    return this.park.wanted();
  }

  @Post("catch")
  catchAll() {
    return this.park.catchAll();
  }

  @Delete(":id")
  escape(@Param("id", ParseIntPipe) id: number) {
    return this.park.escape(id);
  }
}
