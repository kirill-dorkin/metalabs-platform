// Корневой модуль — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, Get, Global, Module } from "@nestjs/common";
import { LogService } from "./common/log.service";
import { NotesModule } from "./notes/notes.module";

@Controller("logs")
export class LogsController {
  constructor(private readonly log: LogService) {}
  @Get() all() { return this.log.all(); }
}

@Global()
@Module({ providers: [LogService], exports: [LogService] })
export class LogModule {}

@Module({
  imports: [LogModule, NotesModule],
  controllers: [LogsController],
})
export class AppModule {}
