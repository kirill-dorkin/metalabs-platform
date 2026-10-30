// Корневой контроллер
import { Controller, Get } from "@nestjs/common";

@Controller()
export class AppController {
  @Get()
  hello() {
    return "Привет из NestJS!";
  }
}
