// API — заготовка: маршруты готовы, охраны и обёрток нет. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, Get, Module, Param, ParseIntPipe } from "@nestjs/common";
import { ErrorsService } from "./common/errors.service";

let rateCalls = 0;

@Controller()
export class AppController {
  constructor(private readonly errors: ErrorsService) {}

  @Get("health") health() { return "ok"; }

  // «дорогой» расчёт курса
  @Get("rates") rates() { rateCalls++; return { usd: 87.5, calls: rateCalls }; }

  @Get("boom") boom() { throw new Error("Сломалось внутри"); }

  @Get("errors") errorsLog() { return this.errors.all(); }

  @Get("orders") orders() { return [{ id: 1, total: 300 }, { id: 2, total: 120 }]; }

  @Get("orders/:id") order(@Param("id", ParseIntPipe) id: number) { return { id, total: 300 }; }
}

@Module({
  controllers: [AppController],
  providers: [ErrorsService],
})
export class AppModule {}
