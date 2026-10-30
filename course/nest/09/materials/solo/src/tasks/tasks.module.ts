// Задачи — заготовка: список и создание без проверок. Дорабатываем по ТЗ (src/TASK.ts).
import { Body, Controller, Get, Injectable, Module, Post } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}
  list() { return this.prisma.task.findMany({ orderBy: { id: "asc" } }); }
  create(data: any) { return this.prisma.task.create({ data }); }
}

@Controller("tasks")
export class TasksController {
  constructor(private readonly tasks: TasksService) {}
  @Get() list() { return this.tasks.list(); }
  @Post() create(@Body() body: any) { return this.tasks.create(body); }
}

@Module({ controllers: [TasksController], providers: [TasksService] })
export class TasksModule {}
