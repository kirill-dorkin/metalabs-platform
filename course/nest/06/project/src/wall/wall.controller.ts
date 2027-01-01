import { Body, Controller, Get, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Throttle } from "@nestjs/throttler";
import { gifPipe } from "./gif.pipe";
import { WallService } from "./wall.service";

// стена гифок: http://localhost:3000/gifs
@Controller("gifs")
export class WallController {
  constructor(private readonly wall: WallService) {}

  @Get()
  all() {
    return this.wall.all();
  }

  // ▸ 5
  @Throttle({ default: { limit: 4, ttl: 60_000 } })
  // ◂
  // ▸ 1
  @Post()
  @UseInterceptors(FileInterceptor("gif"))
  send(
    @UploadedFile(gifPipe) file: Express.Multer.File,
    @Body() body: { from: string },
  ) {
    return this.wall.add(file, body.from);
  }
  // ◂
}
