import { Controller, Get, Module, Param, ParseIntPipe, UseInterceptors } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { AllExceptionsFilter } from "./common/all-exceptions.filter";
import { ApiKeyGuard } from "./common/api-key.guard";
import { CacheInterceptor } from "./common/cache.interceptor";
import { ErrorsService } from "./common/errors.service";
import { Public } from "./common/public.decorator";
import { WrapInterceptor } from "./common/wrap.interceptor";

let rateCalls = 0;

@Controller()
export class AppController {
  constructor(private readonly errors: ErrorsService) {}

  @Public() @Get("health") health() { return "ok"; }

  // «дорогой» расчёт курса — кэшируем
  @Public() @Get("rates") @UseInterceptors(CacheInterceptor)
  rates() { rateCalls++; return { usd: 87.5, calls: rateCalls }; }

  @Public() @Get("boom") boom() { throw new Error("Сломалось внутри"); }

  @Public() @Get("errors") errorsLog() { return this.errors.all(); }

  @Get("orders") orders() { return [{ id: 1, total: 300 }, { id: 2, total: 120 }]; }

  @Get("orders/:id") order(@Param("id", ParseIntPipe) id: number) { return { id, total: 300 }; }
}

@Module({
  controllers: [AppController],
  providers: [
    ErrorsService,
    { provide: APP_GUARD, useClass: ApiKeyGuard },
    { provide: APP_INTERCEPTOR, useClass: WrapInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
