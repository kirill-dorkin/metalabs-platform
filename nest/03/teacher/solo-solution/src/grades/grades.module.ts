import { Body, Controller, Get, Module, Param, ParseIntPipe, Post } from "@nestjs/common";
import { StudentsModule } from "../students/students.module";
import { FivePointGrading, GRADING } from "./grading";
import { Grade, GradesService } from "./grades.service";

@Controller("grades")
export class GradesController {
  constructor(private readonly grades: GradesService) {}
  @Post() add(@Body() body: Grade) { return this.grades.add(body); }
  @Get("report/:id") report(@Param("id", ParseIntPipe) id: number) { return this.grades.report(id); }
}

@Module({
  imports: [StudentsModule],
  controllers: [GradesController],
  providers: [GradesService, { provide: GRADING, useClass: FivePointGrading }],
})
export class GradesModule {}
