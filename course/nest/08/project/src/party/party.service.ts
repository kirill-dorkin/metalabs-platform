import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

export interface Order {
  title: string;
  cover: string;
  guestId: number;
}

@Injectable()
export class PartyService {
  constructor(private readonly prisma: PrismaService) {}

  // заказать песню
  async order(data: Order) {
    try {
      // ▸ 2
      return await this.prisma.track.create({ data });
      // ◂
    } catch (e) {
      // ▸ 3
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === "P2002")
          throw new ConflictException("Эта песня уже в плейлисте");
        if (e.code === "P2003")
          throw new NotFoundException("Такого гостя нет в списке");
      }
      // ◂
      throw e;
    }
  }

  // весь плейлист
  async playlist() {
    // ▸ 4
    return await this.prisma.track.findMany({
      orderBy: { id: "asc" },
      include: { guest: true },
    });
    // ◂
  }

  // гости и сколько песен заказал каждый
  async guests() {
    // ▸ 5
    return await this.prisma.guest.findMany({
      orderBy: { id: "asc" },
      include: { _count: { select: { tracks: true } } },
    });
    // ◂
  }
}
