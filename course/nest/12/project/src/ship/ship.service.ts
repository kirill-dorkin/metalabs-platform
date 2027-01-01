import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service";
import { TicketData } from "./passenger.decorator";

@Injectable()
export class ShipService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  // касса: записать пассажира и выдать билет
  async buy(name: string) {
    // ▸ 1
    const { id } = await this.prisma.passenger.create({ data: { name } });
    return { ticket: await this.jwt.signAsync({ sub: id, name }) };
    // ◂
  }

  // сесть у свободного окна
  async sit(windowId: number, user: TicketData) {
    // ▸ 4
    const { count } = await this.prisma.window.updateMany({
      where: { id: windowId, passengerId: null },
      data: { passengerId: user.sub },
    });
    if (count === 0) throw new ConflictException("Окно занято");
    return { window: windowId, passenger: user.name };
    // ◂
  }

  // встать и освободить своё окно
  async leave(windowId: number, user: TicketData) {
    // ▸ 5
    const { count } = await this.prisma.window.updateMany({
      where: { id: windowId, passengerId: user.sub },
      data: { passengerId: null },
    });
    if (count === 0) throw new ForbiddenException("Это не ваше окно");
    // ◂
  }

  // дальше готово: кто у какого окна, это видят все
  windows() {
    return this.prisma.window.findMany({ orderBy: { id: "asc" }, include: { passenger: true } });
  }
}
