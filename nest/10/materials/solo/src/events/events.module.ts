// Запись на занятия — заготовка: пути готовы, сервис пишем по ТЗ (src/TASK.ts).
import { Controller, Delete, Get, Headers, HttpCode, Injectable, Module, NotImplementedException, Param, ParseIntPipe, Post } from "@nestjs/common";

@Injectable()
export class EventsService {
  // пишем по ТЗ (src/TASK.ts)
  async list(): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async one(id: number): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async book(eventId: number, user: string): Promise<unknown> { throw new NotImplementedException("Шаг 3"); }
  async cancel(eventId: number, user: string): Promise<void> { throw new NotImplementedException("Шаг 4"); }
}

@Controller("events")
export class EventsController {
  constructor(private readonly events: EventsService) {}
  @Get() list() { return this.events.list(); }
  @Get(":id") one(@Param("id", ParseIntPipe) id: number) { return this.events.one(id); }
  @Post(":id/book") book(@Param("id", ParseIntPipe) id: number, @Headers("x-user") user: string) { return this.events.book(id, user); }
  @Delete(":id/book") @HttpCode(204) cancel(@Param("id", ParseIntPipe) id: number, @Headers("x-user") user: string) { return this.events.cancel(id, user); }
}

@Module({ controllers: [EventsController], providers: [EventsService] })
export class EventsModule {}
