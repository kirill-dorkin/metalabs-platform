// Корневой модуль — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Module } from "@nestjs/common";
import { DocsModule } from "./docs/docs.module";

@Module({ imports: [DocsModule] })
export class AppModule {}
