import { Body, Controller, Get, Patch, Post } from "@nestjs/common";
import { NewTagDto, RepaintDto } from "./dto";
import { WallService } from "./wall.service";

@Controller("tags")
export class WallController {
  constructor(private readonly wall: WallService) {}

  @Get()
  all() {
    return this.wall.all();
  }

  @Post()
  add(@Body() dto: NewTagDto) {
    return this.wall.add(dto).catch(this.wall.nickTaken);
  }

  @Patch()
  repaint(@Body() dto: RepaintDto) {
    return this.wall.repaint(dto);
  }
}
