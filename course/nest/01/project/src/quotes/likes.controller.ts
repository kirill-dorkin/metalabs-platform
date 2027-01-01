import { Body, Controller, Get, Param, ParseIntPipe, Post } from "@nestjs/common";
import { QuotesService } from "./quotes.service";

@Controller("likes")
export class LikesController {
  // ▸ 3
  constructor(private readonly quotes: QuotesService) {}

  @Post(":id")
  like(
    @Param("id", ParseIntPipe) id: number,
    @Body() body: { name: string },
  ) {
    return this.quotes.like(id, body.name);
  }
  // ◂

  // ▸ 6
  @Get("top")
  top() {
    return this.quotes.top();
  }
  // ◂
}
