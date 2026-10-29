// Корневой модуль — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Module } from "@nestjs/common";
import { CatalogModule } from "./catalog/catalog.module";

@Module({ imports: [CatalogModule] })
export class AppModule {}
