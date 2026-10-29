import { Controller, Get, Inject, Module } from "@nestjs/common";
import { CommonModule } from "./common/common.module";
import { SCHOOL_CONFIG, SchoolConfig } from "./config";
import { GradesModule } from "./grades/grades.module";

@Controller()
export class AppController {
  constructor(@Inject(SCHOOL_CONFIG) private readonly cfg: SchoolConfig) {}
  @Get() info() { return this.cfg.school + " · проходной балл " + this.cfg.passMark; }
}

@Module({ imports: [CommonModule, GradesModule], controllers: [AppController] })
export class AppModule {}
