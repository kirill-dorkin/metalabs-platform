// Корневой модуль — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, Get, Global, Module } from "@nestjs/common";
import { TraceService } from "./common/trace.service";
import { ProductsModule } from "./products/products.module";

// GET /trace — кто обработал последний запрос к /products (готово)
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
})
export class AppModule {}
