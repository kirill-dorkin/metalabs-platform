// API заказов: маршруты готовы, но открыты всем, и ошибки у них разные. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, Get, Module, NotFoundException, Param, ParseIntPipe } from "@nestjs/common";
import { ErrorsService } from "./common/errors.service";

const ORDERS = [{ id: 1, total: 300 }, { id: 2, total: 120 }];
let rateCalls = 0;

@Controller()
export class AppController {
  constructor(private readonly errors: ErrorsService) {}

  @Get("health")
  health() { return "ok"; }

  // «дорогой» расчёт курса: calls считает, сколько раз его делали
  @Get("rates")
  rates() { rateCalls++; return { usd: 87.5, calls: rateCalls }; }

  // маршрут с поломкой: нужен для шага 6
  @Get("boom")
  boom() { throw new Error("Сломалось внутри"); }

  // журнал неожиданных ошибок
  @Get("errors")
  errorsLog() { return this.errors.all(); }

  @Get("orders")
  orders() { return ORDERS; }

  @Get("orders/:id")
  order(@Param("id", ParseIntPipe) id: number) {
    const order = ORDERS.find((o) => o.id === id);
    if (!order) throw new NotFoundException("Нет заказа ORD-" + id);
    return order;
  }
}

@Module({
  controllers: [AppController],
  providers: [
    ErrorsService,
  ],
})
export class AppModule {}
