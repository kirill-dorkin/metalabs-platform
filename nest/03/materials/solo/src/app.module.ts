// Корневой модуль — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, Get, Module } from "@nestjs/common";
import { GradesModule } from "./grades/grades.module";

@Controller()
export class AppController {
  @Get() info() { return "Школа"; }
}

@Module({ imports: [GradesModule], controllers: [AppController] })
export class AppModule {}
