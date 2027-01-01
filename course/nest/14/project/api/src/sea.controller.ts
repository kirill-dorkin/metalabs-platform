import { Body, Controller, Delete, Get, HttpCode, Param, Post } from "@nestjs/common";
import { SeaService } from "./sea.service";
import { ShotDto } from "./shot.dto";

@Controller()
export class SeaController {
  constructor(private readonly sea: SeaService) {}

  @Get("maps/:lake") map(@Param("lake") lake: string) { return this.sea.map(lake); }
  @Post("shots") fire(@Body() shot: ShotDto) { return this.sea.fire(shot); }
  @Delete("shots/:lake") @HttpCode(204) clear(@Param("lake") lake: string) { this.sea.clear(lake); }
}
