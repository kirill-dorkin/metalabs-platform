// Оценки — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Injectable } from "@nestjs/common";

export type Grade = { studentId: number; subject: string; score: number };

@Injectable()
export class GradesService {
  private grades: Grade[] = [];

  add(body: Grade): string {
    throw new Error("Ещё не сделано");
  }

  report(studentId: number): string {
    throw new Error("Ещё не сделано");
  }
}
