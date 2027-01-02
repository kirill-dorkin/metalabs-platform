import { Body, Controller, Get, Param, ParseIntPipe, Post, UseGuards } from "@nestjs/common";
import { IceService } from "./ice.service";
import { MasterGuard } from "./master.guard";

@Controller("ice")
export class IceController {
  constructor(private ice: IceService) {}

  @Get()
  list() {
    return this.ice.list();
  }

  @Post(":id/buy")
  buy(@Param("id", ParseIntPipe) id: number) {
    return this.ice.buy(id);
  }

  @Post()
  @UseGuards(MasterGuard)
  fill(@Body("name") name: string) {
    return this.ice.fill(name);
  }
}
