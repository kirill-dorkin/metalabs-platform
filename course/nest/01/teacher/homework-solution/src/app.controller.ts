// Корневой контроллер
import { Controller, Get } from "@nestjs/common";

@Controller()
export class AppController {
  @Get()
  info() {
    return { name: "Магазин API", version: 1 };
  }
}
