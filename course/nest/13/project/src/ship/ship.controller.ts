import { Body, Controller, Get, Param, ParseIntPipe, Post } from "@nestjs/common";
import { Me, TokenPirate } from "../auth/me.decorator";
import { Public } from "../auth/public.decorator";
import { Roles } from "../auth/roles.decorator";
import { BoardDto } from "./dto";
import { ShipService } from "./ship.service";

@Controller()
export class ShipController {
  constructor(private readonly ship: ShipService) {}

  @Public()
  @Get("crew")
  crew() {
    return this.ship.crew();
  }

  // это игра: входим по имени, без пароля. Вход с паролем был в уроке NestJS #11
  @Public()
  @Post("board")
  board(@Body() dto: BoardDto) {
    return this.ship.board(dto.name);
  }

  // метка уже стоит, но без охранника она никого не держит
  @Roles("captain")
  @Get("cabin")
  cabin() {
    return this.ship.cabin();
  }

  // ▸ 4
  @Roles("cook")
  @Post("soup")
  soup(@Me() me: TokenPirate) {
    return this.ship.soup(me.name);
  }

  @Roles("captain")
  @Post("wheel")
  wheel(@Me() me: TokenPirate) {
    return this.ship.turn(me.name);
  }
  // ◂

  // роли тут не помогут: сундук есть у каждого. Чей он, проверит сервис
  @Get("chests/:id")
  chest(@Param("id", ParseIntPipe) id: number, @Me() me: TokenPirate) {
    return this.ship.open(id, me);
  }
}
