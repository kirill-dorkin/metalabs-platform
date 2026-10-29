// Шкала оценок — подменяемая часть (токен GRADING)
import { Inject, Injectable } from "@nestjs/common";
import { SCHOOL_CONFIG, SchoolConfig } from "../config";

export const GRADING = "GRADING";
export interface Grading { mark(avg: number): string }

// «сдал / не сдал» — по проходному баллу из настроек
@Injectable()
export class PassFailGrading implements Grading {
  constructor(@Inject(SCHOOL_CONFIG) private readonly cfg: SchoolConfig) {}
  mark(avg: number) { return avg >= this.cfg.passMark ? "сдал" : "не сдал"; }
}

// пятибалльная
@Injectable()
export class FivePointGrading implements Grading {
  mark(avg: number) { return "оценка " + (avg >= 85 ? 5 : avg >= 70 ? 4 : avg >= 55 ? 3 : 2); }
}
