import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { BookingDto } from "./dto";

// тип для tx: клиент базы внутри транзакции
type Tx = Prisma.TransactionClient;

@Injectable()
export class HallService {
  constructor(private readonly prisma: PrismaService) {}

  // все столики. Раньше это был массив в сервисе
  async tables() {
    // ▸ 1
    return this.prisma.table.findMany({ orderBy: { id: "asc" } });
    // ◂
  }

  // новая бронь: столик, торты и гости
  async book(dto: BookingDto) {
    const { tableId, cakes, guests } = dto;
    // ▸ 2
    return this.prisma.$transaction(async (tx) => {
      await this.takeTable(tx, tableId, guests.length);
      await this.takeCakes(tx, cakes);
      return tx.booking.create({
        data: { tableId, cakes, guests: { create: guests } },
        include: { guests: true },
      });
    });
    // ◂
  }

  // занять столик: он свободен, и всем хватит места
  private async takeTable(tx: Tx, id: number, people: number) {
    // ▸ 3
    const { count } = await tx.table.updateMany({
      where: { id, free: true, seats: { gte: people } },
      data: { free: false },
    });
    if (count === 0) throw new ConflictException("Столик занят или мал");
    // ◂
  }

  // отложить торты для гостей
  private async takeCakes(tx: Tx, cakes: number) {
    // ▸ 4
    const { count } = await tx.cake.updateMany({
      where: { left: { gte: cakes } },
      data: { left: { decrement: cakes } },
    });
    if (count === 0) throw new ConflictException("Столько тортов нет");
    // ◂
  }

  // гости пересаживаются за другой столик
  async move(id: number, newId: number) {
    // ▸ 5
    return this.prisma.$transaction(async (tx) => {
      const { tableId, guests } = await this.findBooking(tx, id);
      await tx.table.update({ where: { id: tableId }, data: { free: true } });
      await this.takeTable(tx, newId, guests.length);
      return tx.booking.update({ where: { id }, data: { tableId: newId } });
    });
    // ◂
  }

  // дальше готово: этим пользуется сайт
  private async findBooking(tx: Tx, id: number) {
    const booking = await tx.booking.findUnique({ where: { id }, include: { guests: true } });
    if (!booking) throw new NotFoundException("Такой брони нет");
    return booking;
  }

  bookings() {
    return this.prisma.booking.findMany({ orderBy: { id: "asc" }, include: { guests: true } });
  }

  cake() {
    return this.prisma.cake.findFirst();
  }

  newEvening() {
    return this.prisma.newEvening();
  }
}
