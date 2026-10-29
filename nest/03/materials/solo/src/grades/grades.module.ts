// Модуль оценок — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Body, Controller, Get, Module, Param, ParseIntPipe, Post } from "@nestjs/common";
import { Grade, GradesService } from "./grades.service";

@Controller("grades")
export class GradesController {
  constructor(private readonly grades: GradesService) {}
  @Post() add(@Body() body: Grade) { return this.grades.add(body); }
  @Get("report/:id") report(@Param("id", ParseIntPipe) id: number) { return this.grades.report(id); }
}

@Module({
  controllers: [GradesController],
  providers: [GradesService],
})
export class GradesModule {}
