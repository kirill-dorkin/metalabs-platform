import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { TokenPirate } from "../auth/me.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { ISLANDS, LOOT, MAP, SOUP } from "./ship";

@Injectable()
export class ShipService {
  private turns = 0;

  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  // открыть сундук: можно хозяину и капитану
  async open(id: number, me: TokenPirate) {
    const chest = await this.prisma.chest.findUnique({ where: { id } });
    if (!chest) throw new NotFoundException("Нет сундука " + id);
    // ▸ 5
    const mine = chest.pirateId === me.sub;
    if (!mine && me.role !== "captain")
      throw new ForbiddenException("Попугай кричит: чужой сундук!");
    // ◂
    return { chest: id, loot: chest.loot };
  }

  // дальше готово: подняться на борт. Всё, что в базе о пирате, идёт в ответ и в токен
  async board(name: string) {
    const loot = LOOT[(await this.prisma.pirate.count()) % LOOT.length];
    const { id, ...pirate } = await this.prisma.pirate.upsert({
      where: { name },
      update: {},
      create: { name, chest: { create: { loot } } },
    });
    return { ...pirate, token: await this.jwt.signAsync({ sub: id, ...pirate }) };
  }

  crew() {
    return this.prisma.pirate.findMany({ orderBy: { id: "asc" }, include: { chest: { select: { id: true } } } });
  }

  cabin() {
    return { map: MAP };
  }

  soup(cook: string) {
    return { cook, soup: SOUP };
  }

  turn(captain: string) {
    this.turns += 1;
    return { captain, course: ISLANDS[this.turns % ISLANDS.length] };
  }
}
