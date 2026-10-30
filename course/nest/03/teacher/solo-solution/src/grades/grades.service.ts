import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { LoggerService } from "../common/logger.service";
import { SCHOOL_CONFIG, SchoolConfig } from "../config";
import { StudentsService } from "../students/students.module";
import { GRADING, Grading } from "./grading";

export type Grade = { studentId: number; subject: string; score: number };

@Injectable()
export class GradesService {
  private grades: Grade[] = [];

  constructor(
    private readonly students: StudentsService,
    private readonly logger: LoggerService,
    @Inject(SCHOOL_CONFIG) private readonly cfg: SchoolConfig,
    @Inject(GRADING) private readonly grading: Grading,
  ) {}

  add(body: Grade) {
    const student = this.students.findOne(body.studentId);
    if (body.score === undefined || body.score < 0 || body.score > this.cfg.maxScore) {
      throw new BadRequestException("Оценка от 0 до " + this.cfg.maxScore);
    }
    this.grades.push({ studentId: student.id, subject: body.subject, score: body.score });
    this.logger.log("оценка: " + student.name + " " + body.score);
    return student.name + ": " + body.subject + " " + body.score;
  }

  report(studentId: number) {
    const student = this.students.findOne(studentId);
    const scores = this.grades.filter((g) => g.studentId === studentId).map((g) => g.score);
    if (!scores.length) throw new NotFoundException("У " + student.name + " ещё нет оценок");
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    return student.name + ": среднее " + avg + " · " + this.grading.mark(avg);
  }
}
