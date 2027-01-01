// Корневой модуль, заготовка. Дописывайте по ТЗ (src/TASK.ts): шаг 2
import { Controller, Get, Module } from "@nestjs/common";
import { ProductsModule } from "./products/products.module";

@Controller()
export class AppController {
  @Get() home() { return { name: "Картинки товаров" }; }
  @Get("health") health() { return { name: "Сервер работает" }; }
}

@Module({ imports: [ProductsModule], controllers: [AppController] })
export class AppModule {}
