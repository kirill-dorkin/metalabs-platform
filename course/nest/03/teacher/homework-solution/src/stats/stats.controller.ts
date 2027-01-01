import { Controller, Get } from "@nestjs/common";
import { StatsService } from "./stats.service";

@Controller("stats")
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  @Get() summary() { return this.stats.summary(); }
  @Get("low-stock") lowStock() { return this.stats.lowStock(); }
  @Get("revenue") revenue() { return this.stats.revenue(); }
  @Get("unsold") unsold() { return this.stats.unsold(); }

  // БОНУС
  @Get("top") top() { return this.stats.top(); }
}
