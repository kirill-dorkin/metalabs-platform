// Задачи: CRUD — готово с уроков 9–10
import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { PartialType } from "@nestjs/mapped-types";
import { IsBoolean, IsOptional, IsString, Length } from "class-validator";
import { PrismaService } from "../prisma.service";

export class TaskDto {
  @IsString() @Length(3, 80, { message: "$property: от 3 до 80 символов" }) title: string;
  @IsOptional() @IsBoolean() done?: boolean;
}
export class UpdateTaskDto extends PartialType(TaskDto) {}

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}
  list() { return this.prisma.task.findMany({ orderBy: { id: "asc" } }); }
  create(dto: TaskDto) { return this.prisma.task.create({ data: dto }); }
  private async find(id: number) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) throw new NotFoundException("Нет задачи " + id);
    return task;
  }
  async update(id: number, dto: UpdateTaskDto) { await this.find(id); return this.prisma.task.update({ where: { id }, data: dto }); }
  async remove(id: number) { await this.find(id); await this.prisma.task.delete({ where: { id } }); }
}

@Controller("tasks")
export class TasksController {
  constructor(private readonly tasks: TasksService) {}
  @Get() list() { return this.tasks.list(); }
  @Post() create(@Body() dto: TaskDto) { return this.tasks.create(dto); }
  @Patch(":id") update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateTaskDto) { return this.tasks.update(id, dto); }
  @Delete(":id") @HttpCode(204) remove(@Param("id", ParseIntPipe) id: number) { return this.tasks.remove(id); }
}

@Module({ controllers: [TasksController], providers: [TasksService] })
export class TasksModule {}
