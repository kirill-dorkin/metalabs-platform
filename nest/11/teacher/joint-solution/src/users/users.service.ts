// Пользователи: хэш пароля хранится, наружу — никогда
import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";

// что можно показывать — всё, кроме passwordHash
export const PUBLIC = { id: true, email: true, name: true, createdAt: true } satisfies Prisma.UserSelect;

const ROUNDS = 10; // «стоимость» хэша: больше — дольше подбирать

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(email: string, name: string, password: string) {
    const passwordHash = await bcrypt.hash(password, ROUNDS);
    try {
      return await this.prisma.user.create({ data: { email, name, passwordHash }, select: PUBLIC });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ConflictException("Email уже занят");
      throw e;
    }
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: PUBLIC });
    if (!user) throw new NotFoundException("Нет пользователя " + id);
    return user;
  }

  // проверка пароля: одна и та же ошибка для «нет такого email» и «неверный пароль»
  async verify(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!user || !ok) throw new UnauthorizedException("Неверный email или пароль");
    return this.findOne(user.id);
  }

  async changePassword(id: number, oldPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("Нет пользователя " + id);
    if (!(await bcrypt.compare(oldPassword, user.passwordHash))) throw new UnauthorizedException("Старый пароль неверный");
    await this.prisma.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(newPassword, ROUNDS) } });
  }
}
