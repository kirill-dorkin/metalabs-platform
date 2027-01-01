import { ConflictException, HttpException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { NewTagDto, RepaintDto } from "./dto";

// что видят прохожие: хэша в списке нет
const PUBLIC = { nick: true, text: true, color: true };

@Injectable()
export class WallService {
  constructor(private readonly prisma: PrismaService) {}

  // новая надпись
  async add({ nick, word, text, color }: NewTagDto) {
    // ▸ 1
    const wordHash = await bcrypt.hash(word, 10);
    return this.prisma.tag.create({
      data: { nick, text, color, wordHash },
      select: PUBLIC,
    });
    // ◂
  }

  // вся стена: новые надписи первыми
  async all() {
    // ▸ 2
    return this.prisma.tag.findMany({
      select: PUBLIC,
      orderBy: { id: "desc" },
    });
    // ◂
  }

  // перерисовать надпись: это может только её автор
  async repaint({ nick, word, text }: RepaintDto) {
    // ▸ 5
    const closed = await this.prisma.tag.count({
      where: { nick, misses: { gte: 2 } },
    });
    if (closed > 0) throw new HttpException("Хватит гадать", 429);
    // ◂
    // ▸ 3
    const tag = await this.prisma.tag.findUnique({ where: { nick } });
    if (!tag || !(await bcrypt.compare(word, tag.wordHash))) {
      await this.addMiss(nick);
      throw new UnauthorizedException("Не тот ник или слово");
    }
    return this.prisma.tag.update({
      where: { nick },
      data: { text, misses: 0 },
      select: PUBLIC,
    });
    // ◂
  }

  // дальше готово: записать ошибку автору с таким ником, если он есть
  private async addMiss(nick: string) {
    await this.prisma.tag.updateMany({ where: { nick }, data: { misses: { increment: 1 } } });
  }

  // ник уже занят: база ответила P2002
  nickTaken(e: unknown): never {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      throw new ConflictException("Этот ник уже есть на стене");
    throw e;
  }
}
