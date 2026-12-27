import { ConflictException, Controller, Delete, Get, Headers, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class EventsService {
  constructor(private readonly db: PrismaService) {}

  async list() {
    const events = await this.db.event.findMany({ orderBy: { id: 'asc' } })
    return events
  }

  async one(id: number) {
    const event = await this.db.event.findUnique({ where: { id }, include: { bookings: true } })
    if (event === null) this.noEvent(id)
    return event
  }

  async book(eventId: number, user: string) {
    try {
      return await this.db.$transaction(t => this.takeSeat(t, eventId, user))
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Вы уже записаны')
      }
      throw e
    }
  }

  private async takeSeat(t: Prisma.TransactionClient, eventId: number, user: string) {
    if (!(await t.event.findUnique({ where: { id: eventId } }))) this.noEvent(eventId)
    const result = await t.event.updateMany({ where: { id: eventId, seats: { gt: 0 } }, data: { seats: { decrement: 1 } } })
    if (!result.count) throw new ConflictException('Мест нет')
    return t.booking.create({ data: { user, eventId }, include: { event: true } })
  }

  async cancel(eventId: number, user: string) {
    await this.db.$transaction(async function (t) {
      const gone = await t.booking.deleteMany({ where: { user, eventId } })
      if (gone.count < 1) throw new NotFoundException('Вы не записаны')
      await t.event.update({ data: { seats: { increment: 1 } }, where: { id: eventId } })
    })
  }

  private noEvent(id: number): never {
    throw new NotFoundException(`Нет события ${id}`)
  }
}

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}
  @Get() list() { return this.events.list() }
  @Get(':id') one(@Param('id', ParseIntPipe) id: number) { return this.events.one(id) }
  @Post(':id/book') book(@Param('id', ParseIntPipe) id: number, @Headers('x-user') user: string) { return this.events.book(id, user) }
  @Delete(':id/book') @HttpCode(204) cancel(@Param('id', ParseIntPipe) id: number, @Headers('x-user') user: string) { return this.events.cancel(id, user) }
}

@Module({ controllers: [EventsController], providers: [EventsService] })
export class EventsModule {}
