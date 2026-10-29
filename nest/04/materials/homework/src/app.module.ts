// Корневой модуль — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Module } from "@nestjs/common";
import { OrdersModule } from "./orders/orders.module";

@Module({ imports: [OrdersModule] })
export class AppModule {}
