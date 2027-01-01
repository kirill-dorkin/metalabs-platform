import { Controller, Get, Query } from "@nestjs/common";
import { QuotesService } from "./quotes.service";

// ▸ 1
@Controller("quotes")
export class QuotesController {
  constructor(private readonly quotes: QuotesService) {}

  @Get()
  findAll(@Query("author") author?: string) {
    return this.quotes.findAll(author);
  }
}
// ◂
