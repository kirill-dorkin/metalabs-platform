// API заказов: охрана, обёртка и фильтр подключены для всего приложения
import { Controller, Get, Module, NotFoundException, Param, UseInterceptors } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { ApiKeyGuard } from "./common/api-key.guard";
import { CacheInterceptor } from "./common/cache.interceptor";
import { ErrorsFilter } from "./common/errors.filter";
import { ErrorsService } from "./common/errors.service";
import { OrderNumberPipe } from "./common/order-number.pipe";
import { Public } from "./common/public.decorator";
import { WrapInterceptor } from "./common/wrap.interceptor";

const ORDERS = [{ id: 1, total: 300 }, { id: 2, total: 120 }];
let rateCalls = 0;

@Controller()
export class AppController {
  constructor(private readonly errors: ErrorsService) {}

  @Public()
  @Get("health")
  health() { return "ok"; }

  // «дорогой» расчёт курса: calls считает, сколько раз его делали
  @Public()
  @UseInterceptors(CacheInterceptor)
  @Get("rates")
  rates() { rateCalls++; return { usd: 87.5, calls: rateCalls }; }

  // маршрут с поломкой: нужен для шага 6
  @Public()
  @Get("boom")
  boom() { throw new Error("Сломалось внутри"); }

  // журнал неожиданных ошибок
  @Get("errors")
  errorsLog() { return this.errors.all(); }

  @Get("orders")
  orders() { return ORDERS; }

  @Get("orders/:id")
  order(@Param("id", OrderNumberPipe) id: number) {
    const order = ORDERS.find((o) => o.id === id);
    if (!order) throw new NotFoundException("Нет заказа ORD-" + id);
    return order;
  }
}

@Module({
  controllers: [AppController],
  providers: [
    ErrorsService,
    { provide: APP_INTERCEPTOR, useClass: WrapInterceptor },
    { provide: APP_GUARD, useClass: ApiKeyGuard },
    { provide: APP_FILTER, useClass: ErrorsFilter },
  ],
})
export class AppModule {}
