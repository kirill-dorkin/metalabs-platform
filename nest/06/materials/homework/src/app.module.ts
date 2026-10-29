// Корневой модуль — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Controller, Get, Module } from "@nestjs/common";
import { ProductsModule } from "./products/products.module";

@Controller()
export class AppController {
  @Get() home() { return { name: "Картинки товаров" }; }
}

@Module({ imports: [ProductsModule], controllers: [AppController] })
export class AppModule {}
