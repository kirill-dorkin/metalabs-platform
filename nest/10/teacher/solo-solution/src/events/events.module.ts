import { ConflictException, Controller, Delete, Get, Headers, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  list() { return this.prisma.event.findMany({ orderBy: { id: "asc" } }); }

  async one(id: number) {
    const event = await this.prisma.event.findUnique({ where: { id }, include: { bookings: { orderBy: { id: "asc" } } } });
    if (!event) throw new NotFoundException("Нет события " + id);
    return event;
  }

  // занять место и записать — вместе или никак
  book(eventId: number, user: string) {
    return this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) throw new NotFoundException("Нет события " + eventId);
      const { count } = await tx.event.updateMany({ where: { id: eventId, seats: { gte: 1 } }, data: { seats: { decrement: 1 } } });
      if (count === 0) throw new ConflictException("Мест нет");
      try {
        return await tx.booking.create({ data: { eventId, user }, include: { event: true } });
      } catch (e) {
        // место уже списано — но исключение откатит транзакцию, и оно вернётся
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ConflictException("Вы уже записаны");
        throw e;
      }
    });
  }

  cancel(eventId: number, user: string) {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.booking.deleteMany({ where: { eventId, user } });
      if (count === 0) throw new NotFoundException("Вы не записаны");
      await tx.event.update({ where: { id: eventId }, data: { seats: { increment: 1 } } });
    });
  }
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
