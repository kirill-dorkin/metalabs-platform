// Читатели: хэш PIN хранится, наружу никогда
import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";

// что можно показывать: всё, кроме pinHash
export const PUBLIC = { id: true, card: true, name: true, createdAt: true } satisfies Prisma.ReaderSelect;

const ROUNDS = 10; // «стоимость» хэша: больше, значит дольше подбирать

@Injectable()
export class ReadersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(card: string, name: string, pin: string) {
    const pinHash = await bcrypt.hash(pin, ROUNDS);
    try {
      return await this.prisma.reader.create({ data: { card, name, pinHash }, select: PUBLIC });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ConflictException("Билет уже записан");
      throw e;
    }
  }

  async findOne(id: number) {
    const reader = await this.prisma.reader.findUnique({ where: { id }, select: PUBLIC });
    if (!reader) throw new NotFoundException("Нет читателя " + id);
    return reader;
  }

  // проверка PIN: одна и та же ошибка для «нет такого билета» и «неверный PIN»
  async verify(card: string, pin: string) {
    const reader = await this.prisma.reader.findUnique({ where: { card } });
    const ok = reader ? await bcrypt.compare(pin, reader.pinHash) : false;
    if (!reader || !ok) throw new UnauthorizedException("Неверный билет или PIN");
    return this.findOne(reader.id);
  }

  async changePin(id: number, oldPin: string, newPin: string) {
    const reader = await this.prisma.reader.findUnique({ where: { id } });
    if (!reader) throw new NotFoundException("Нет читателя " + id);
    if (!(await bcrypt.compare(oldPin, reader.pinHash))) throw new UnauthorizedException("Старый PIN неверный");
    await this.prisma.reader.update({ where: { id }, data: { pinHash: await bcrypt.hash(newPin, ROUNDS) } });
  }
}
