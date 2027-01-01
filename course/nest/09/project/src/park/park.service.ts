import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ParkService {
  constructor(private readonly prisma: PrismaService) {}

  // карта парка: её видят посетители
  async map() {
    return await this.prisma.dino.findMany({
      orderBy: { id: "asc" },
      // ▸ 4
      where: { escapedAt: null },
      select: {
        id: true, icon: true, name: true, kind: true, food: true,
      },
      // ◂
    });
  }

  // динозавр сбежал
  async escape(id: number) {
    try {
      // ▸ 3
      return await this.prisma.dino.update({
        where: { id },
        data: { escapedAt: new Date() },
        select: { name: true, food: true },
      });
      // ◂
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025")
        throw new NotFoundException("Такого динозавра в парке нет");
      throw e;
    }
  }

  // кого ищет охрана
  async wanted() {
    // ▸ 5
    return await this.prisma.dino.findMany({
      where: { escapedAt: { not: null } },
      select: { icon: true, name: true, kind: true, food: true },
    });
    // ◂
  }

  // всех вернули в парк
  async catchAll() {
    // ▸ 6
    return await this.prisma.dino.updateMany({
      where: { escapedAt: { not: null } },
      data: { escapedAt: null },
    });
    // ◂
  }
}
