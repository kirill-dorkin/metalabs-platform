// Корневой модуль — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, Get, Module } from "@nestjs/common";
import { AvatarModule } from "./avatar/avatar.module";

@Controller()
export class AppController {
  @Get() home() { return { name: "Аватары API" }; }
  @Get("ping") ping() { return "pong"; }
}

@Module({
  imports: [AvatarModule],
  controllers: [AppController],
})
export class AppModule {}
