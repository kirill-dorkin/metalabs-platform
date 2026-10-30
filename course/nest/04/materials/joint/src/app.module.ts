// Корневой модуль — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Module } from "@nestjs/common";
import { ProductsModule } from "./products/products.module";

@Module({ imports: [ProductsModule] })
export class AppModule {}
