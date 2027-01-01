// Контроллер задач — только пути и вызовы сервиса
import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { TodosService } from "./todos.service";

@Controller("todos")
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Get()
  findAll(@Query("done") done?: string) {
    return this.todosService.findAll(done === undefined ? undefined : done === "true");
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.todosService.findOne(id);
  }

  @Post()
  create(@Body() body: { text?: string }) {
    return this.todosService.create(body.text);
  }

  @Patch(":id")
  update(@Param("id", ParseIntPipe) id: number, @Body() body: { text?: string; done?: boolean }) {
    return this.todosService.update(id, body);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseIntPipe) id: number) {
    this.todosService.remove(id);
  }
}
