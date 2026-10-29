import { Controller, Get, Global, MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { HttpErrorFilter } from "./common/http-error.filter";
import { RequestIdMiddleware } from "./common/request-id.middleware";
import { TraceService } from "./common/trace.service";
import { ProductsModule } from "./products/products.module";

// GET /trace — кто обработал последний запрос к /products
@Controller("trace")
export class TraceController {
  constructor(private readonly trace: TraceService) {}
  @Get() last() { return this.trace.last(); }
}

@Global()
@Module({ providers: [TraceService], exports: [TraceService] })
export class TraceModule {}

@Module({
  imports: [TraceModule, ProductsModule],
  controllers: [TraceController],
  providers: [{ provide: APP_FILTER, useClass: HttpErrorFilter }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes("products");
  }
}
