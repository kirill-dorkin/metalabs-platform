import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { PartialType } from "@nestjs/mapped-types";
import { Prisma } from "@prisma/client";
import { Transform } from "class-transformer";
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

export class CreateTaskDto {
  @IsString() @Length(2, 60, { message: "$property: от 2 до 60 символов" }) title: string;
  @IsOptional() @IsInt() @Min(1, { message: "$property: от 1 до 3" }) @Max(3, { message: "$property: от 1 до 3" }) priority?: number;
  @IsOptional() @IsBoolean() done?: boolean;
}
export class UpdateTaskDto extends PartialType(CreateTaskDto) {}
export class TasksQueryDto {
  @IsOptional() @Transform(({ value }) => value === "true") @IsBoolean() done?: boolean;
  @IsOptional() @IsIn(["id", "priority"]) sort?: "id" | "priority";
}

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  list(q: TasksQueryDto) {
    const orderBy: Prisma.TaskOrderByWithRelationInput[] = q.sort === "priority" ? [{ priority: "desc" }, { id: "asc" }] : [{ id: "asc" }];
    return this.prisma.task.findMany({ where: q.done === undefined ? {} : { done: q.done }, orderBy });
  }

  create(dto: CreateTaskDto) { return this.prisma.task.create({ data: dto }); }

  async update(id: number, dto: UpdateTaskDto) {
    try {
      return await this.prisma.task.update({ where: { id }, data: dto });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") throw new NotFoundException("Нет задачи " + id);
      throw e;
    }
  }

  removeDone() { return this.prisma.task.deleteMany({ where: { done: true } }); }
  completeAll() { return this.prisma.task.updateMany({ where: { done: false }, data: { done: true } }); }
}

@Controller("tasks")
export class TasksController {
  constructor(private readonly tasks: TasksService) {}
  @Get() list(@Query() q: TasksQueryDto) { return this.tasks.list(q); }
  @Post() create(@Body() dto: CreateTaskDto) { return this.tasks.create(dto); }
  // слова — выше :id
  @Post("complete-all") completeAll() { return this.tasks.completeAll(); }
  @Delete("done") removeDone() { return this.tasks.removeDone(); }
  @Patch(":id") update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateTaskDto) { return this.tasks.update(id, dto); }
}

@Module({ controllers: [TasksController], providers: [TasksService] })
export class TasksModule {}
