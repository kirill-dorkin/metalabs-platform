// Корневой модуль — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Module } from "@nestjs/common";
import { UsersModule } from "./users/users.module";

@Module({ imports: [UsersModule] })
export class AppModule {}
